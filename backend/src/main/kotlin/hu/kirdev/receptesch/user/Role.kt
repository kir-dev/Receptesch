package hu.kirdev.receptesch.user

enum class Role {
    USER,
    ADMIN,
    ;

    fun isAdmin(): Boolean = this == ADMIN
}
