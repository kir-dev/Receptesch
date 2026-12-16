package hu.kirdev.receptesch.auth

import hu.kirdev.receptesch.recipe.RecipeRepository
import hu.kirdev.receptesch.security.createOidcSession
import hu.kirdev.receptesch.user.Role
import hu.kirdev.receptesch.user.UserRepository
import jakarta.servlet.http.Cookie
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.MockHttpServletRequestDsl
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.patch
import org.springframework.test.web.servlet.post

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndSecurityIntegrationTest {

    @Autowired
    private lateinit var mockMvc: MockMvc

    @Autowired
    private lateinit var recipeRepository: RecipeRepository

    @Autowired
    private lateinit var userRepository: UserRepository

    @BeforeEach
    @AfterEach
    fun cleanUsers() {
        recipeRepository.findAll().forEach { recipe ->
            recipeRepository.clearForkedFromReferences(recipe.id)
            recipeRepository.deleteStepDependenciesByRecipeId(recipe.id)
            recipeRepository.deleteStarsByRecipeId(recipe.id)
        }
        recipeRepository.deleteAll()
        userRepository.deleteAll()
    }

    private fun fetchCsrfToken(): String =
        mockMvc.get("/api/auth/csrf")
            .andExpect { status { isNoContent() } }
            .andReturn()
            .response
            .getHeader("X-XSRF-TOKEN")!!

    private fun MockHttpServletRequestDsl.withSpaCsrf(token: String = fetchCsrfToken()) {
        cookie(Cookie("XSRF-TOKEN", token))
        header("X-XSRF-TOKEN", token)
    }

    @Test
    fun `csrf endpoint issues XSRF cookie and header`() {
        mockMvc.get("/api/auth/csrf")
            .andExpect {
                status { isNoContent() }
                header { exists("X-XSRF-TOKEN") }
                cookie { exists("XSRF-TOKEN") }
            }
    }

    @Test
    fun `unauthenticated GET users me returns 401 ProblemDetail`() {
        mockMvc.get("/api/users/me")
            .andExpect {
                status { isUnauthorized() }
                content { contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON) }
                jsonPath("$.status") { value(401) }
            }
    }

    @Test
    fun `mutating API call without CSRF token is rejected with 403`() {
        val (_, session) = createOidcSession(userRepository, "csrf_user", Role.USER)

        mockMvc.patch("/api/users/me") {
            this.session = session
            contentType = MediaType.APPLICATION_JSON
            content = """{"displayName": "No CSRF"}"""
        }.andExpect {
            status { isForbidden() }
        }
    }

    @Test
    fun `OIDC session fetches current user, updates displayName, and logs out`() {
        val (_, session) = createOidcSession(
            userRepository = userRepository,
            username = "koli_chef",
            role = Role.USER,
            displayName = "Koli Séf",
            email = "koli@sch.bme.hu",
        )

        mockMvc.get("/api/users/me") {
            this.session = session
        }.andExpect {
            status { isOk() }
            jsonPath("$.username") { value("koli_chef") }
            jsonPath("$.displayName") { value("Koli Séf") }
            jsonPath("$.email") { value("koli@sch.bme.hu") }
            jsonPath("$.role") { value("USER") }
        }

        mockMvc.patch("/api/users/me") {
            this.session = session
            withSpaCsrf()
            contentType = MediaType.APPLICATION_JSON
            content = """{"displayName": "Új Koli Séf"}"""
        }.andExpect {
            status { isOk() }
            jsonPath("$.displayName") { value("Új Koli Séf") }
        }

        mockMvc.post("/api/auth/logout") {
            this.session = session
            withSpaCsrf()
        }.andExpect {
            status { isNoContent() }
        }

        mockMvc.get("/api/users/me") {
            this.session = session
        }.andExpect {
            status { isUnauthorized() }
        }
    }

    @Test
    fun `profile displayName validation returns 400 with fieldErrors`() {
        val (_, session) = createOidcSession(userRepository, "val_user", Role.USER)

        mockMvc.patch("/api/users/me") {
            this.session = session
            withSpaCsrf()
            contentType = MediaType.APPLICATION_JSON
            content = """{"displayName": "A"}"""
        }.andExpect {
            status { isBadRequest() }
            content { contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON) }
            jsonPath("$.fieldErrors.displayName") { exists() }
        }
    }

    @Test
    fun `public user profile is accessible without authentication`() {
        val (user, _) = createOidcSession(
            userRepository = userRepository,
            username = "public_chef",
            role = Role.USER,
            displayName = "Publikus Séf",
        )

        mockMvc.get("/api/users/${user.id}")
            .andExpect {
                status { isOk() }
                jsonPath("$.username") { value("public_chef") }
                jsonPath("$.displayName") { value("Publikus Séf") }
                jsonPath("$.recipeCount") { value(0) }
                jsonPath("$.email") { doesNotExist() }
            }
    }

    @Test
    fun `disabled user session is rejected with 401`() {
        val (_, session) = createOidcSession(
            userRepository = userRepository,
            username = "disabled_chef",
            role = Role.USER,
            enabled = false,
        )

        mockMvc.get("/api/users/me") {
            this.session = session
        }.andExpect {
            status { isUnauthorized() }
        }
    }

    @Test
    fun `openapi spec endpoint is publicly accessible`() {
        mockMvc.get("/v3/api-docs")
            .andExpect {
                status { isOk() }
                jsonPath("$.info.title") { value("Receptesch API") }
            }
    }
}
