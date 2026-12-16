package hu.kirdev.receptesch.user

import jakarta.validation.constraints.Size
import java.time.Instant

data class UserDto(
    val id: Long,
    val username: String,
    val displayName: String,
    val email: String?,
    val role: Role,
    val enabled: Boolean,
    val createdAt: Instant,
) {
    companion object {
        fun from(entity: UserEntity): UserDto =
            UserDto(
                id = entity.id,
                username = entity.username,
                displayName = entity.displayName,
                email = entity.email,
                role = entity.role,
                enabled = entity.enabled,
                createdAt = entity.createdAt,
            )
    }
}

data class PublicUserDto(
    val id: Long,
    val username: String,
    val displayName: String,
    val recipeCount: Long,
    val createdAt: Instant,
)

data class UpdateProfileRequest(
    @field:Size(min = 2, max = 64, message = "A megjelenített név 2 és 64 karakter között legyen.")
    val displayName: String? = null,
)
