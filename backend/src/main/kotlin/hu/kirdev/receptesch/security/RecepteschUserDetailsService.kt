package hu.kirdev.receptesch.security

import hu.kirdev.receptesch.user.UserRepository
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.security.core.userdetails.UserDetailsService
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.stereotype.Service

@Service
class RecepteschUserDetailsService(
    private val userRepository: UserRepository,
) : UserDetailsService {

    override fun loadUserByUsername(username: String): UserDetails {
        val user = userRepository.findByUsernameIgnoreCase(username.trim())
            ?: throw UsernameNotFoundException("User not found: $username")
        return RecepteschUserDetails.from(user)
    }
}
