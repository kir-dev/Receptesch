package hu.kirdev.receptesch.user

import hu.kirdev.receptesch.recipe.RecipeRepository
import hu.kirdev.receptesch.security.createOidcSession
import hu.kirdev.receptesch.taxonomy.CategoryRepository
import jakarta.servlet.http.Cookie
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpSession
import org.springframework.test.web.servlet.MockHttpServletRequestDsl
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.patch
import org.springframework.test.web.servlet.post
import tools.jackson.databind.ObjectMapper

@SpringBootTest
@AutoConfigureMockMvc
class AdminUserManagementIntegrationTest {

    @Autowired
    private lateinit var mockMvc: MockMvc

    @Autowired
    private lateinit var objectMapper: ObjectMapper

    @Autowired
    private lateinit var recipeRepository: RecipeRepository

    @Autowired
    private lateinit var categoryRepository: CategoryRepository

    @Autowired
    private lateinit var userRepository: UserRepository

    @BeforeEach
    fun cleanUp() {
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

    private fun registerSession(username: String, role: String = "USER"): Pair<Long, MockHttpSession> {
        val (user, session) = createOidcSession(
            userRepository = userRepository,
            username = username,
            role = Role.valueOf(role),
            displayName = "Név $username",
        )
        return user.id to session
    }

    @Test
    fun `admin user endpoints reject guests with 401 and regular users with 403`() {
        mockMvc.get("/api/admin/users").andExpect { status { isUnauthorized() } }

        val (_, userSession) = registerSession("plain_user", "USER")
        mockMvc.get("/api/admin/users") {
            session = userSession
        }.andExpect { status { isForbidden() } }
    }

    @Test
    fun `admin manages roles, disables accounts, enforces safety guards, and deletes users with recipes`() {
        val (adminId, adminSession) = registerSession("root_admin", "ADMIN")
        val (userId, userSession) = registerSession("member_joe", "USER")

        val catId = categoryRepository.findBySlug("foetel")!!.id
        mockMvc.post("/api/recipes") {
            withSpaCsrf()
            session = userSession
            contentType = MediaType.APPLICATION_JSON
            content = """
                {
                  "title": "Joe receptje",
                  "baseServings": 2,
                  "prepTimeMin": 5,
                  "cookTimeMin": 10,
                  "difficulty": "EASY",
                  "categoryId": $catId,
                  "ingredients": [{"name": "Tojás", "amount": 2, "unit": "DB"}]
                }
            """.trimIndent()
        }.andExpect { status { isCreated() } }

        mockMvc.get("/api/admin/users?q=joe") {
            session = adminSession
        }.andExpect {
            status { isOk() }
            jsonPath("$.totalElements") { value(1) }
            jsonPath("$.items[0].username") { value("member_joe") }
            jsonPath("$.items[0].recipeCount") { value(1) }
        }

        mockMvc.patch("/api/admin/users/$adminId/role") {
            withSpaCsrf()
            session = adminSession
            contentType = MediaType.APPLICATION_JSON
            content = """{"role": "USER"}"""
        }.andExpect { status { isConflict() } }

        mockMvc.patch("/api/admin/users/$adminId/status") {
            withSpaCsrf()
            session = adminSession
            contentType = MediaType.APPLICATION_JSON
            content = """{"enabled": false}"""
        }.andExpect { status { isBadRequest() } }

        mockMvc.delete("/api/admin/users/$adminId") {
            withSpaCsrf()
            session = adminSession
        }.andExpect { status { isBadRequest() } }

        mockMvc.patch("/api/admin/users/$userId/role") {
            withSpaCsrf()
            session = adminSession
            contentType = MediaType.APPLICATION_JSON
            content = """{"role": "ADMIN"}"""
        }.andExpect {
            status { isOk() }
            jsonPath("$.role") { value("ADMIN") }
        }
        mockMvc.patch("/api/admin/users/$userId/role") {
            withSpaCsrf()
            session = adminSession
            contentType = MediaType.APPLICATION_JSON
            content = """{"role": "USER"}"""
        }.andExpect {
            status { isOk() }
            jsonPath("$.role") { value("USER") }
        }

        mockMvc.patch("/api/admin/users/$userId/status") {
            withSpaCsrf()
            session = adminSession
            contentType = MediaType.APPLICATION_JSON
            content = """{"enabled": false}"""
        }.andExpect {
            status { isOk() }
            jsonPath("$.enabled") { value(false) }
        }

        mockMvc.get("/api/users/me") {
            session = userSession
        }.andExpect { status { isUnauthorized() } }

        mockMvc.delete("/api/admin/users/$userId") {
            withSpaCsrf()
            session = adminSession
        }.andExpect { status { isConflict() } }

        mockMvc.delete("/api/admin/users/$userId?deleteRecipes=true") {
            withSpaCsrf()
            session = adminSession
        }.andExpect { status { isNoContent() } }

        mockMvc.get("/api/recipes")
            .andExpect {
                status { isOk() }
                jsonPath("$.totalElements") { value(0) }
            }
    }
}
