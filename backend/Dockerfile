# ---------- 1. Aşama: derleme ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Önce sadece proje dosyaları: kod değişse bile paket katmanı önbellekten gelir.
COPY NuGet.Config ./
COPY src/FixTrack.Domain/FixTrack.Domain.csproj src/FixTrack.Domain/
COPY src/FixTrack.Application/FixTrack.Application.csproj src/FixTrack.Application/
COPY src/FixTrack.Infrastructure/FixTrack.Infrastructure.csproj src/FixTrack.Infrastructure/
COPY src/FixTrack.API/FixTrack.API.csproj src/FixTrack.API/
RUN dotnet restore src/FixTrack.API/FixTrack.API.csproj

# Sonra kaynak kod.
COPY src/ src/
RUN dotnet publish src/FixTrack.API/FixTrack.API.csproj -c Release -o /app/publish --no-restore

# ---------- 2. Aşama: çalıştırma ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .

# Uygulama root değil, imajdaki hazır "app" kullanıcısıyla çalışır.
USER $APP_UID

EXPOSE 8080
ENTRYPOINT ["dotnet", "FixTrack.API.dll"]