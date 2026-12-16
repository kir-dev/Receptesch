package hu.kirdev.receptesch.config

import hu.kirdev.receptesch.oidcuser.RecepteschOidcUserService
import jakarta.servlet.http.HttpServletResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.security.access.hierarchicalroles.RoleHierarchy
import org.springframework.security.access.hierarchicalroles.RoleHierarchyImpl
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.csrf.CookieCsrfTokenRepository
import org.springframework.security.web.csrf.CsrfFilter
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler
import org.springframework.web.cors.CorsConfiguration
import org.springframework.web.cors.CorsConfigurationSource
import org.springframework.web.cors.UrlBasedCorsConfigurationSource

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class WebSecurityConfig(
    @param:Value("\${receptesch.frontend-url:http://localhost:5173}")
    private val frontendUrl: String,
) {

    @Bean
    fun securityFilterChain(
        http: HttpSecurity,
        recepteschOidcUserService: RecepteschOidcUserService,
    ): SecurityFilterChain {
        val csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse()
        val csrfRequestHandler = CsrfTokenRequestAttributeHandler().apply {
            setCsrfRequestAttributeName("_csrf")
        }

        http
            .csrf { csrf ->
                csrf
                    .csrfTokenRepository(csrfRepository)
                    .csrfTokenRequestHandler(csrfRequestHandler)
            }
            .addFilterAfter(CsrfHeaderFilter(), CsrfFilter::class.java)
            .cors { }
            .authorizeHttpRequests { authorize ->
                authorize
                    .requestMatchers(
                        "/v3/api-docs/**",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/actuator/health",
                        "/actuator/health/**",
                        "/error",
                    ).permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/users/{id:\\d+}").permitAll()
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/categories",
                        "/api/tags",
                        "/api/recipes",
                        "/api/recipes/**",
                        "/api/uploads/**",
                    ).permitAll()
                    .requestMatchers("/api/admin/**").hasRole("ADMIN")
                    .requestMatchers("/api/**").authenticated()
                    .anyRequest().permitAll()
            }
            // SPA-friendly: return 401 ProblemDetail for unauthenticated API calls,
            // and redirect browser navigations to AuthSCH OAuth2 login.
            .exceptionHandling { exceptions ->
                exceptions
                    .authenticationEntryPoint { request, response, _ ->
                        if (request.requestURI.startsWith("/api/")) {
                            response.status = HttpServletResponse.SC_UNAUTHORIZED
                            response.contentType = MediaType.APPLICATION_PROBLEM_JSON_VALUE
                            response.characterEncoding = "UTF-8"
                            response.writer.write(
                                """{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Bejelentkezés szükséges."}""",
                            )
                        } else {
                            response.sendRedirect("/oauth2/authorization/authsch")
                        }
                    }
                    .accessDeniedHandler { _, response, _ ->
                        response.status = HttpServletResponse.SC_FORBIDDEN
                        response.contentType = MediaType.APPLICATION_PROBLEM_JSON_VALUE
                        response.characterEncoding = "UTF-8"
                        response.writer.write(
                            """{"type":"about:blank","title":"Forbidden","status":403,"detail":"Nincs jogosultságod ehhez a művelethez."}""",
                        )
                    }
            }
            .oauth2Login { oauth2 ->
                oauth2
                    .userInfoEndpoint { endpoint ->
                        endpoint.oidcUserService(recepteschOidcUserService)
                    }
                    .defaultSuccessUrl(frontendUrl, true)
                    .failureHandler { _, response, exception ->
                        val errorCode = if (
                            exception is OAuth2AuthenticationException &&
                            exception.error.errorCode == "account_disabled"
                        ) {
                            "disabled"
                        } else {
                            "auth_failed"
                        }
                        response.sendRedirect("${frontendUrl.trimEnd('/')}/login?error=$errorCode")
                    }
            }
            .logout { logout ->
                logout.logoutSuccessUrl(frontendUrl)
            }

        return http.build()
    }

    @Bean
    fun roleHierarchy(): RoleHierarchy =
        RoleHierarchyImpl.fromHierarchy(
            """
            ROLE_ADMIN > ROLE_USER
            ROLE_USER > ROLE_GUEST
            """.trimIndent(),
        )

    @Bean
    fun corsConfigurationSource(): CorsConfigurationSource {
        val configuration = CorsConfiguration().apply {
            allowedOrigins = listOf(frontendUrl, "http://localhost:5173").distinct()
            allowedMethods = listOf("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
            allowedHeaders = listOf("*")
            exposedHeaders = listOf("X-XSRF-TOKEN")
            allowCredentials = true
            maxAge = 3600L
        }
        return UrlBasedCorsConfigurationSource().apply {
            registerCorsConfiguration("/**", configuration)
        }
    }
}
