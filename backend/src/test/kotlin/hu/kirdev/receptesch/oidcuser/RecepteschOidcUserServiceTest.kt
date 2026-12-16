package hu.kirdev.receptesch.oidcuser

import hu.kirdev.receptesch.security.buildOidcUser
import hu.kirdev.receptesch.user.Role
import hu.kirdev.receptesch.user.UserEntity
import hu.kirdev.receptesch.user.UserRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class RecepteschOidcUserServiceTest {

    private lateinit var userRepository: UserRepository
    private lateinit var service: RecepteschOidcUserService
    private val adminExternalId = "admin-authsch-uuid"

    @BeforeEach
    fun setUp() {
        userRepository = mockk()
        service = RecepteschOidcUserService(
            userRepository = userRepository,
            bootstrapAdminIds = setOf(adminExternalId),
        )
    }

    @Test
    fun `first login prefers pek uid over email and preferred username`() {
        every { userRepository.findByExternalId("user-pek") } returns null
        every { userRepository.existsByUsernameIgnoreCase("miklos_pek") } returns false
        val savedSlot = slot<UserEntity>()
        every { userRepository.save(capture(savedSlot)) } answers { savedSlot.captured }

        val principal = buildOidcUser(
            subject = "user-pek",
            name = "Bácsi Miklós",
            email = "mbacsim@example.com",
            preferredUsername = "mbacsim",
            pekUid = "miklos_pek",
        )

        val result = service.upsertUser(principal)

        assertEquals("miklos_pek", savedSlot.captured.username)
        assertEquals("Bácsi Miklós", savedSlot.captured.displayName)
        assertEquals("mbacsim@example.com", savedSlot.captured.email)
        assertTrue(result.authorities.any { it.authority == "ROLE_USER" })
    }

    @Test
    fun `first login accepts numeric pek uid claim`() {
        every { userRepository.findByExternalId("user-pek-num") } returns null
        every { userRepository.existsByUsernameIgnoreCase("42069") } returns false
        val savedSlot = slot<UserEntity>()
        every { userRepository.save(capture(savedSlot)) } answers { savedSlot.captured }

        val principal = buildOidcUser(
            subject = "user-pek-num",
            name = "Bácsi Miklós",
            email = "mbacsim@example.com",
            pekUid = 42069L,
        )

        service.upsertUser(principal)

        assertEquals("42069", savedSlot.captured.username)
    }

    @Test
    fun `first login creates USER with sanitized unique username and ROLE_USER authority when pek uid absent`() {
        every { userRepository.findByExternalId("user-1") } returns null
        every { userRepository.existsByUsernameIgnoreCase("kovacs_bela") } returns false
        val savedSlot = slot<UserEntity>()
        every { userRepository.save(capture(savedSlot)) } answers { savedSlot.captured }

        val principal = buildOidcUser(
            subject = "user-1",
            name = "Kovács Béla",
            email = "bela@sch.bme.hu",
            preferredUsername = "Kovács Béla",
        )

        val result = service.upsertUser(principal)

        assertEquals("user-1", savedSlot.captured.externalId)
        assertEquals("kovacs_bela", savedSlot.captured.username)
        assertEquals("Kovács Béla", savedSlot.captured.displayName)
        assertEquals("bela@sch.bme.hu", savedSlot.captured.email)
        assertEquals(Role.USER, savedSlot.captured.role)
        assertTrue(result.authorities.any { it.authority == "ROLE_USER" })
    }

    @Test
    fun `returning user migrates legacy username to pek uid on login`() {
        val existing = UserEntity(
            id = 1L,
            externalId = adminExternalId,
            username = "mbacsim",
            displayName = "Bácsi Miklós",
            email = "mbacsim@example.com",
            role = Role.ADMIN,
            enabled = true,
        )
        every { userRepository.findByExternalId(adminExternalId) } returns existing
        every { userRepository.findByUsernameIgnoreCase("bacsim") } returns null
        every { userRepository.save(existing) } returns existing

        val principal = buildOidcUser(
            subject = adminExternalId,
            name = "Bácsi Miklós",
            email = "mbacsim@example.com",
            pekUid = "bacsim",
        )

        service.upsertUser(principal)

        assertEquals("bacsim", existing.username)
    }

    @Test
    fun `returning user migration avoids collision with another user`() {
        val existing = UserEntity(
            id = 1L,
            externalId = "existing-1",
            username = "mbacsim",
            displayName = "Bácsi Miklós",
            email = "mbacsim@example.com",
            role = Role.USER,
            enabled = true,
        )
        val otherUser = UserEntity(
            id = 99L,
            externalId = "other-99",
            username = "bacsim",
            displayName = "Másik Felhasználó",
            email = "other@example.com",
            role = Role.USER,
            enabled = true,
        )
        every { userRepository.findByExternalId("existing-1") } returns existing
        every { userRepository.findByUsernameIgnoreCase("bacsim") } returns otherUser
        every { userRepository.findByUsernameIgnoreCase("bacsim_2") } returns null
        every { userRepository.save(existing) } returns existing

        val principal = buildOidcUser(
            subject = "existing-1",
            name = "Bácsi Miklós",
            email = "mbacsim@example.com",
            pekUid = "bacsim",
        )

        service.upsertUser(principal)

        assertEquals("bacsim_2", existing.username)
    }

    @Test
    fun `returning user already matching pek uid keeps username unchanged`() {
        val existing = UserEntity(
            id = 1L,
            externalId = "existing-1",
            username = "bacsim",
            displayName = "Bácsi Miklós",
            email = "mbacsim@example.com",
            role = Role.USER,
            enabled = true,
        )
        every { userRepository.findByExternalId("existing-1") } returns existing
        every { userRepository.save(existing) } returns existing

        val principal = buildOidcUser(
            subject = "existing-1",
            name = "Bácsi Miklós",
            email = "mbacsim@example.com",
            pekUid = "bacsim",
        )

        service.upsertUser(principal)

        assertEquals("bacsim", existing.username)
    }

    @Test
    fun `username collision appends numeric suffix`() {
        every { userRepository.findByExternalId("user-2") } returns null
        every { userRepository.existsByUsernameIgnoreCase("gipsz") } returns true
        every { userRepository.existsByUsernameIgnoreCase("gipsz_2") } returns false
        val savedSlot = slot<UserEntity>()
        every { userRepository.save(capture(savedSlot)) } answers { savedSlot.captured }

        val principal = buildOidcUser(
            subject = "user-2",
            name = "Gipsz Jakab",
            email = "gipsz@sch.bme.hu",
        )

        service.upsertUser(principal)

        assertEquals("gipsz_2", savedSlot.captured.username)
    }

    @Test
    fun `bootstrap admin internalId is elevated to ADMIN on first and returning login`() {
        every { userRepository.findByExternalId(adminExternalId) } returns null
        every { userRepository.existsByUsernameIgnoreCase(any()) } returns false
        val savedSlot = slot<UserEntity>()
        every { userRepository.save(capture(savedSlot)) } answers { savedSlot.captured }

        val principal = buildOidcUser(
            subject = adminExternalId,
            name = "Miklós",
            email = "miklos@sch.bme.hu",
        )

        val result = service.upsertUser(principal)

        assertEquals(Role.ADMIN, savedSlot.captured.role)
        assertTrue(result.authorities.any { it.authority == "ROLE_ADMIN" })
    }

    @Test
    fun `returning user preserves custom displayName and DB-assigned ADMIN role while syncing email`() {
        val existing = UserEntity(
            id = 42L,
            externalId = "existing-1",
            username = "existing_chef",
            displayName = "Egyedi Séf Név",
            email = "old@sch.bme.hu",
            role = Role.ADMIN,
            enabled = true,
        )
        every { userRepository.findByExternalId("existing-1") } returns existing
        every { userRepository.save(existing) } returns existing

        val principal = buildOidcUser(
            subject = "existing-1",
            name = "AuthSCH Teljes Név",
            email = "new@sch.bme.hu",
        )

        val result = service.upsertUser(principal)

        assertEquals("Egyedi Séf Név", existing.displayName)
        assertEquals("new@sch.bme.hu", existing.email)
        assertEquals(Role.ADMIN, existing.role)
        assertTrue(result.authorities.any { it.authority == "ROLE_ADMIN" })
    }

    @Test
    fun `disabled user is rejected during OIDC login`() {
        val disabled = UserEntity(
            id = 7L,
            externalId = "disabled-1",
            username = "banned_user",
            displayName = "Tiltott",
            email = "banned@sch.bme.hu",
            role = Role.USER,
            enabled = false,
        )
        every { userRepository.findByExternalId("disabled-1") } returns disabled

        val principal = buildOidcUser(subject = "disabled-1", name = "Tiltott")

        val ex = assertThrows<OAuth2AuthenticationException> {
            service.upsertUser(principal)
        }
        assertEquals("account_disabled", ex.error.errorCode)
    }
}
