# Planlanan kaynak yolları: uygulama iskeleti tamamlanınca doğrulayın.
FROM node:22-alpine AS frontend
WORKDIR /app
COPY src/frontend/ ./
RUN npm ci && npm run build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /source
COPY src/backend/ ./src/backend/
RUN dotnet publish src/backend/FitTrack.Api/FitTrack.Api.csproj -c Release -o /out
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /out/ .
COPY --from=frontend /app/dist/ ./wwwroot/
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "FitTrack.Api.dll"]
