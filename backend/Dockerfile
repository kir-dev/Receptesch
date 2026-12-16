FROM gradle:jdk25 AS build
WORKDIR /home/gradle/src
# The gradle image volume-mounts /home/gradle/.gradle, so cache written there
# is discarded between RUN layers. Keep it on a normal path instead.
ENV GRADLE_USER_HOME=/home/gradle/cache

COPY --chown=gradle:gradle gradle/ gradle/
COPY --chown=gradle:gradle gradlew settings.gradle.kts build.gradle.kts ./
RUN chmod +x gradlew && ./gradlew --no-daemon dependencies

COPY --chown=gradle:gradle src/ src/
RUN ./gradlew --no-daemon bootJar -x test

FROM eclipse-temurin:25-jre-alpine
LABEL org.opencontainers.image.authors="kir-dev@sch.bme.hu" \
      org.opencontainers.image.source="https://github.com/kir-dev/Receptesch"

RUN apk add --no-cache tzdata && mkdir -p /data/uploads
ENV TZ=Europe/Budapest

COPY --from=build /home/gradle/src/build/libs/receptesch.jar /opt/receptesch/
WORKDIR /opt/receptesch

RUN java -Djarmode=tools -jar receptesch.jar extract --destination application \
    && rm receptesch.jar

WORKDIR /opt/receptesch/application

EXPOSE 8080
ENTRYPOINT ["java", "-Dspring.profiles.include=env", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=70", "-jar", "/opt/receptesch/application/receptesch.jar"]
