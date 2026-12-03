namespace FixTrack.Application.Interfaces.Identity;

/// <summary>
/// Kullanıcıların görünen bilgilerini (ad soyad) Identity'den okur.
/// Application katmanı Identity'yi bilmediği için bu soru bir interface üzerinden sorulur.
/// </summary>
public interface IUserDirectory
{
    /// <summary>
    /// Verilen kullanıcı ID'lerinin ad soyadını tek sorguda döner.
    /// Bulunamayan ID'ler sözlükte yer almaz.
    /// </summary>
    Task<IReadOnlyDictionary<Guid, string>> GetFullNamesAsync(
        IReadOnlyCollection<Guid> userIds,
        CancellationToken cancellationToken = default);
}
