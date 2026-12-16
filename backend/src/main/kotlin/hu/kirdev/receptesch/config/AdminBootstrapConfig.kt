package hu.kirdev.receptesch.config

import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.io.ClassPathResource
import java.util.Properties

/**
 * Loads AuthSCH internalIds that should be elevated to [hu.kirdev.receptesch.user.Role.ADMIN] on login.
 *
 * Combines entries from `classpath:config/admins.properties` (modeled after FoodEx's
 * `superusers.properties`) with optional comma-separated IDs from `receptesch.admin-ids`
 * (`RECEPTESCH_ADMIN_IDS`).
 */
@Configuration
class AdminBootstrapConfig(
    @param:Value("\${receptesch.admin-ids:}")
    private val envAdminIds: String,
) {

    @Bean
    fun bootstrapAdminIds(): Set<String> {
        val ids = linkedSetOf<String>()

        val resource = ClassPathResource("config/admins.properties")
        if (resource.exists()) {
            val props = Properties()
            resource.inputStream.use { props.load(it) }
            props.stringPropertyNames()
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .forEach { ids += it }
        }

        envAdminIds.split(',')
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .forEach { ids += it }

        return ids
    }
}
