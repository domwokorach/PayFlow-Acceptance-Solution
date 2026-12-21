FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B -ntp -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN apk upgrade --no-cache \
    && apk add --no-cache curl \
    && addgroup -S -g 10001 payflow \
    && adduser -S -D -H -u 10001 -G payflow payflow
COPY --from=build /workspace/target/payflow-api-0.1.0.jar app.jar
USER 10001:10001
EXPOSE 8081
# Size the heap from the container limit (small cloud instances) and exit on OOM so the platform restarts it.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+ExitOnOutOfMemoryError"
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl --fail --silent "http://127.0.0.1:${PORT:-8081}/actuator/health" || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
