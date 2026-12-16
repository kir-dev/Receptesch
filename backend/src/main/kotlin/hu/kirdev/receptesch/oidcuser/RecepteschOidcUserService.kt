package hu.kirdev.receptesch.oidcuser

import hu.kirdev.receptesch.user.Role
import hu.kirdev.receptesch.user.UserEntity
import hu.kirdev.receptesch.user.UserRepository
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.security.core.GrantedAuthority
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.text.Normalizer

/**
 * Upserts a [UserEntity] on every AuthSCH OIDC login and assigns Spring Security
 * role authorities, following `FoodExOidcUserService`.
 */
@Service
open class RecepteschOidcUserService(
    private val userRepository: UserRepository,
    @param:Qualifier("bootstrapAdminIds")
    private val bootstrapAdminIds: Set<String>,
) : OidcUserService() {

    private val log = LoggerFactory.getLogger(javaClass)

    @Transactional(readOnly = false)
    override fun loadUser(userRequest: OidcUserRequest): OidcUser {
        val authschUser = super.loadUser(userRequest)
        return upsertUser(RecepteschOidcUser(authschUser))
    }

    @Transactional(readOnly = false)
    open fun upsertUser(oidcUser: RecepteschOidcUser): RecepteschOidcUser {
        val existing = userRepository.findByExternalId(oidcUser.internalId)

        if (existing != null && !existing.enabled) {
            log.warn("Blocked OIDC login for disabled userId={}", existing.id)
            throw OAuth2AuthenticationException(
                OAuth2Error("account_disabled", "A fiókod le van tiltva.", null),
            )
        }

        val isBootstrapAdmin = oidcUser.internalId in bootstrapAdminIds

        val user = if (existing != null) {
            if (isBootstrapAdmin) {
                existing.role = Role.ADMIN
            }
            oidcUser.requiredEmail?.let { existing.email = it }
            existing
        } else {
            val role = if (isBootstrapAdmin) Role.ADMIN else Role.USER
            UserEntity(
                externalId = oidcUser.internalId,
                username = generateUniqueUsername(oidcUser),
                displayName = oidcUser.requiredName.trim().take(64).ifBlank { "Ismeretlen" },
                email = oidcUser.requiredEmail,
                role = role,
                enabled = true,
            )
        }

        val saved = userRepository.save(user)
        oidcUser.extraAuthorities = authoritiesFor(saved.role)
        log.info(
            "OIDC login: userId={} created={} role={}",
            saved.id,
            existing == null,
            saved.role,
        )

        return oidcUser
    }

    private fun authoritiesFor(role: Role): List<GrantedAuthority> =
        listOf(SimpleGrantedAuthority("ROLE_${role.name}"))

    internal fun generateUniqueUsername(oidcUser: RecepteschOidcUser): String {
        val rawCandidate = oidcUser.preferredUsernameClaim
            ?: oidcUser.requiredEmail?.substringBefore('@')
            ?: oidcUser.requiredName

        val base = sanitizeUsername(rawCandidate)
        if (!userRepository.existsByUsernameIgnoreCase(base)) {
            return base
        }

        var suffix = 2
        while (true) {
            val suffixStr = "_$suffix"
            val candidate = base.take(32 - suffixStr.length) + suffixStr
            if (!userRepository.existsByUsernameIgnoreCase(candidate)) {
                return candidate
            }
            suffix++
        }
    }

    internal fun sanitizeUsername(raw: String): String {
        val ascii = Normalizer.normalize(raw.trim().lowercase(), Normalizer.Form.NFD)
            .replace(DIACRITICS_REGEX, "")
            .replace(INVALID_CHARS_REGEX, "_")
            .replace(MULTI_UNDERSCORE_REGEX, "_")
            .trim('_', '.', '-')

        val candidate = when {
            ascii.length >= 3 -> ascii.take(32)
            ascii.isNotEmpty() -> "${ascii}_user".take(32)
            else -> "user"
        }
        return candidate
    }

    companion object {
        private val DIACRITICS_REGEX = Regex("\\p{InCombiningDiacriticalMarks}+")
        private val INVALID_CHARS_REGEX = Regex("[^a-z0-9._-]+")
        private val MULTI_UNDERSCORE_REGEX = Regex("_+")
    }
}
