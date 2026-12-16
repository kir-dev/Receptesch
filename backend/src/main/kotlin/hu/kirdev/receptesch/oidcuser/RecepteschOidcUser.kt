package hu.kirdev.receptesch.oidcuser

import org.springframework.security.core.GrantedAuthority
import org.springframework.security.oauth2.core.oidc.user.OidcUser

/**
 * AuthSCH OIDC principal wrapper modeled after `FoodExOidcUser`.
 *
 * Exposes the stable AuthSCH `sub` (`internalId`), the PéK user id (`pek.sch.bme.hu:uid`),
 * and appends application `ROLE_*` authorities resolved by [RecepteschOidcUserService].
 */
class RecepteschOidcUser(private val oidcUser: OidcUser) : OidcUser by oidcUser {

    val internalId: String
        get() = requireNotNull(subject) { "OIDC subject is missing" }

    val pekUid: String?
        get() = getClaimAsString(PEK_UID_CLAIM)?.trim()?.takeIf { it.isNotBlank() }

    val requiredName: String
        get() = fullName?.takeIf { it.isNotBlank() }
            ?: name.takeIf { it.isNotBlank() }
            ?: nickName?.takeIf { it.isNotBlank() }
            ?: preferredUsername?.takeIf { it.isNotBlank() }
            ?: "Ismeretlen"

    val requiredEmail: String?
        get() = email?.takeIf { it.isNotBlank() }

    val preferredUsernameClaim: String?
        get() = preferredUsername?.takeIf { it.isNotBlank() }
            ?: nickName?.takeIf { it.isNotBlank() }

    var extraAuthorities: List<GrantedAuthority> = emptyList()

    override fun getAuthorities(): MutableCollection<out GrantedAuthority> =
        (oidcUser.authorities + extraAuthorities).toMutableList()

    companion object {
        const val PEK_UID_CLAIM = "pek.sch.bme.hu:uid"
    }
}
