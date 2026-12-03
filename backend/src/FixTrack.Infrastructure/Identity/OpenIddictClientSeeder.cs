using Microsoft.Extensions.DependencyInjection;
using OpenIddict.Abstractions;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace FixTrack.Infrastructure.Identity;

public static class OpenIddictClientSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();

        var manager = scope.ServiceProvider
            .GetRequiredService<IOpenIddictApplicationManager>();

        var postmanClient = new OpenIddictApplicationDescriptor
        {
            ClientId = "fixtrack-postman",
            DisplayName = "FixTrack Postman Development Client",
            ClientType = ClientTypes.Public,
            ConsentType = ConsentTypes.Implicit,

            RedirectUris =
            {
                new Uri("https://oauth.pstmn.io/v1/callback"),
                new Uri("https://oauth.pstmn.io/v1/browser-callback")
            },

            Permissions =
            {
                Permissions.Endpoints.Authorization,
                Permissions.Endpoints.Token,

                Permissions.GrantTypes.AuthorizationCode,
                Permissions.GrantTypes.RefreshToken,

                Permissions.ResponseTypes.Code,

                Permissions.Scopes.Profile,
                Permissions.Scopes.Email,
                Permissions.Scopes.Roles
            },

            Requirements =
            {
                Requirements.Features.ProofKeyForCodeExchange
            }
        };

        var spaClient = new OpenIddictApplicationDescriptor
        {
            ClientId = "fixtrack-spa",
            DisplayName = "FixTrack React Frontend",
            ClientType = ClientTypes.Public,
            ConsentType = ConsentTypes.Implicit,

            RedirectUris =
            {
                new Uri("http://localhost:5173/callback")
            },

            // Çıkıştan sonra yalnızca bu adrese dönülebilir.
            PostLogoutRedirectUris =
            {
                new Uri("http://localhost:5173/login")
            },

            Permissions =
            {
                Permissions.Endpoints.Authorization,
                Permissions.Endpoints.Token,
                Permissions.Endpoints.EndSession,

                Permissions.GrantTypes.AuthorizationCode,
                Permissions.GrantTypes.RefreshToken,

                Permissions.ResponseTypes.Code,

                Permissions.Scopes.Profile,
                Permissions.Scopes.Email,
                Permissions.Scopes.Roles
            },

            Requirements =
            {
                Requirements.Features.ProofKeyForCodeExchange
            }
        };

        await CreateOrUpdateAsync(manager, postmanClient);
        await CreateOrUpdateAsync(manager, spaClient);
    }

    private static async Task CreateOrUpdateAsync(
        IOpenIddictApplicationManager manager,
        OpenIddictApplicationDescriptor descriptor)
    {
        var existingApplication = await manager.FindByClientIdAsync(descriptor.ClientId!);

        if (existingApplication is null)
        {
            await manager.CreateAsync(descriptor);
        }
        else
        {
            await manager.UpdateAsync(existingApplication, descriptor);
        }
    }
}
