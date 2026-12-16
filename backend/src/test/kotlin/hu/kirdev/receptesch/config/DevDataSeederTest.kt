package hu.kirdev.receptesch.config

import hu.kirdev.receptesch.recipe.RecipeRepository
import hu.kirdev.receptesch.recipe.RecipeStarRepository
import hu.kirdev.receptesch.user.UserRepository
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles
import kotlin.test.assertTrue

@SpringBootTest
@ActiveProfiles("dev")
class DevDataSeederTest {

    @Autowired
    private lateinit var userRepository: UserRepository

    @Autowired
    private lateinit var recipeRepository: RecipeRepository

    @Autowired
    private lateinit var recipeStarRepository: RecipeStarRepository

    @Test
    fun `dev profile seeds 10 users and at least 100 recipes with stars`() {
        assertTrue(userRepository.count() >= 10L, "Expected >= 10 users, got ${userRepository.count()}")
        assertTrue(recipeRepository.count() >= 100L, "Expected >= 100 recipes, got ${recipeRepository.count()}")
        assertTrue(recipeStarRepository.count() > 100L, "Expected stars to be seeded")
    }
}
