package hu.kirdev.receptesch.security

import hu.kirdev.receptesch.oidcuser.RecepteschOidcUser
import hu.kirdev.receptesch.user.Role
import hu.kirdev.receptesch.user.UserEntity
import hu.kirdev.receptesch.user.UserRepository
import org.springframework.mock.web.MockHttpSession
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.core.context.SecurityContextImpl
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken
import org.springframework.security.oauth2.core.oidc.OidcIdToken
import org.springframework.security.oauth2.core.oidc.OidcUserInfo
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser
import org.springframework.security.web.context.HttpSessionSecurityContextRepository
import java.time.Instant

fun buildOidcUser(
    subject: String,
    name: String = "Teszt Felhasználó",
    email: String? = "teszt@sch.bme.hu",
    nickname: String? = null,
    preferredUsername: String? = null,
    pekUid: Any? = null,
    role: Role? = null,
): RecepteschOidcUser {
    val claims = mutableMapOf<String, Any>(
        "sub" to subject,
        "name" to name,
    )
    email?.let { claims["email"] = it }
    nickname?.let { claims["nickname"] = it }
    preferredUsername?.let { claims["preferred_username"] = it }
    pekUid?.let { claims[RecepteschOidcUser.PEK_UID_CLAIM] = it }

    val idToken = OidcIdToken(
        "test-id-token-$subject",
        Instant.now(),
        Instant.now().plusSeconds(3600),
        claims,
    )
    val defaultUser = DefaultOidcUser(
        listOf(SimpleGrantedAuthority("OIDC_USER")),
        idToken,
        OidcUserInfo(claims),
        "sub",
    )
    return RecepteschOidcUser(defaultUser).apply {
        if (role != null) {
            extraAuthorities = listOf(SimpleGrantedAuthority("ROLE_${role.name}"))
        }
    }
}

fun createOidcSession(
    userRepository: UserRepository,
    username: String,
    role: Role = Role.USER,
    displayName: String = "Séf $username",
    email: String = "$username@sch.bme.hu",
    externalId: String = "authsch-$username",
    enabled: Boolean = true,
): Pair<UserEntity, MockHttpSession> {
    val user = userRepository.save(
        UserEntity(
            externalId = externalId,
            username = username,
            displayName = displayName,
            email = email,
            role = role,
            enabled = enabled,
        ),
    )
    val principal = buildOidcUser(
        subject = externalId,
        name = displayName,
        email = email,
        preferredUsername = username,
        role = role,
    )
    val auth = OAuth2AuthenticationToken(principal, principal.authorities, "authsch")
    val session = MockHttpSession().apply {
        setAttribute(
            HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
            SecurityContextImpl(auth),
        )
    }
    return user to session
}
