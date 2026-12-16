package hu.kirdev.receptesch.auth

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.http.HttpStatus
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "AuthSCH OIDC session helpers and CSRF bootstrap")
class AuthController {

    @GetMapping("/csrf")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Issue CSRF token cookie and X-XSRF-TOKEN header")
    fun csrf() {
        // CsrfHeaderFilter writes X-XSRF-TOKEN header and CookieCsrfTokenRepository sets XSRF-TOKEN cookie.
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Invalidate current HTTP session")
    fun logout(
        httpRequest: HttpServletRequest,
        httpResponse: HttpServletResponse,
    ) {
        val authentication = SecurityContextHolder.getContext().authentication
        SecurityContextLogoutHandler().logout(httpRequest, httpResponse, authentication)
    }
}
