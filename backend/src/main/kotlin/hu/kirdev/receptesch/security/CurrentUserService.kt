package hu.kirdev.receptesch.security

import hu.kirdev.receptesch.oidcuser.RecepteschOidcUser
import hu.kirdev.receptesch.user.UserEntity
import hu.kirdev.receptesch.user.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

/**
 * Resolves the currently authenticated Receptesch user from Spring Security's context.
 */
@Service
class CurrentUserService(
    private val userRepository: UserRepository,
) {

    @Transactional(readOnly = true)
    fun findCurrentUser(): UserEntity? {
        val authentication = SecurityContextHolder.getContext().authentication ?: return null
        if (!authentication.isAuthenticated) return null

        val user = when (val principal = authentication.principal) {
            is RecepteschOidcUser -> userRepository.findByExternalId(principal.internalId)
            else -> null
        }

        return user?.takeIf { it.enabled }
    }

    @Transactional(readOnly = true)
    fun requireUser(): UserEntity =
        findCurrentUser()
            ?: throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bejelentkezés szükséges.")
}
