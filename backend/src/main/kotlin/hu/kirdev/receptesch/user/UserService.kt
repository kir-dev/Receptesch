package hu.kirdev.receptesch.user

import hu.kirdev.receptesch.security.CurrentUserService
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
class UserService(
    private val userRepository: UserRepository,
    private val currentUserService: CurrentUserService,
) {

    @Transactional(readOnly = true)
    fun getCurrentUser(): UserDto = UserDto.from(currentUserService.requireUser())

    @Transactional
    fun updateProfile(request: UpdateProfileRequest): UserDto {
        val user = currentUserService.requireUser()

        request.displayName?.let { rawName ->
            val trimmed = rawName.trim()
            if (trimmed.length < 2) {
                throw ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A megjelenített név legalább 2 karakter hosszú legyen.",
                )
            }
            user.displayName = trimmed
        }

        return UserDto.from(userRepository.save(user))
    }

    @Transactional(readOnly = true)
    fun getPublicProfile(id: Long): PublicUserDto {
        val user = userRepository.findById(id).orElseThrow {
            ResponseStatusException(HttpStatus.NOT_FOUND, "A felhasználó nem található.")
        }
        return PublicUserDto(
            id = user.id,
            username = user.username,
            displayName = user.displayName,
            recipeCount = userRepository.countAuthoredRecipes(user.id),
            createdAt = user.createdAt,
        )
    }
}
