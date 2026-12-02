namespace FixTrack.IntegrationTests.Infrastructure;

/// <summary>
/// [Collection(ApiCollection.Name)] ile işaretlenen tüm test sınıfları
/// tek bir FixTrackApiFactory'yi (tek API + tek PostgreSQL konteyneri) paylaşır.
/// Konteyner her sınıf için yeniden başlatılmaz; testler hızlı kalır.
/// </summary>
[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<FixTrackApiFactory>
{
    public const string Name = "Api";
}
