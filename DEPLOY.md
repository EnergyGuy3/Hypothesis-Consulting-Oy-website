# Publishing on hypothesisconsulting.fi

The site is static, so GitHub Pages can host it for free. The repository already holds
what Pages needs: `CNAME` (hypothesisconsulting.fi), `.nojekyll`, `robots.txt` and
`sitemap.xml`. Canonical and Open Graph addresses point at https://hypothesisconsulting.fi/.

Sources: GitHub Docs, [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
and [Verifying your custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).

## 1. Turn on GitHub Pages

The repository is private. Pages for a private repository needs a paid GitHub plan
(Pro or above); on the free plan, make the repository public first.

1. Merge the work into `main`.
2. GitHub, Settings of your account, Pages: add and verify `hypothesisconsulting.fi`.
   GitHub shows a TXT record to add at the registrar (step 2). Verifying first stops
   anyone else from claiming the domain on GitHub.
3. Repository, Settings, Pages: Source "Deploy from a branch", branch `main`, folder `/ (root)`.
   Custom domain: `hypothesisconsulting.fi`. Tick "Enforce HTTPS" once the certificate is ready
   (this can take up to an hour after the DNS records work).

## 2. DNS records for hypothesisconsulting.fi

At the registrar's DNS editor, remove any old A, AAAA or CNAME records for `@` and `www`
(for example a parking page), then add:

| Type  | Name | Value |
|-------|------|-------|
| A     | @    | 185.199.108.153 |
| A     | @    | 185.199.109.153 |
| A     | @    | 185.199.110.153 |
| A     | @    | 185.199.111.153 |
| AAAA  | @    | 2606:50c0:8000::153 |
| AAAA  | @    | 2606:50c0:8001::153 |
| AAAA  | @    | 2606:50c0:8002::153 |
| AAAA  | @    | 2606:50c0:8003::153 |
| CNAME | www  | energyguy3.github.io. |
| TXT   | (name GitHub gives, starts with `_github-pages-challenge-`) | (value GitHub gives) |

GitHub then redirects `www.hypothesisconsulting.fi` to `hypothesisconsulting.fi` by itself.
Do not add a wildcard (`*`) record. Check the result in PowerShell:

```powershell
Resolve-DnsName hypothesisconsulting.fi -Type A
```

## 3. hypothesisconsulting.eu

A GitHub Pages site serves one custom domain, so the .eu address should forward to the .fi site.
Two ways, simplest first:

- **Registrar forwarding.** If the registrar offers web or URL forwarding, forward
  `hypothesisconsulting.eu` and `www.hypothesisconsulting.eu` permanently (301) to
  `https://hypothesisconsulting.fi/`. Check that `https://hypothesisconsulting.eu` also works:
  some forwarding services handle only plain http.
- **A second, tiny Pages site.** Create a public repository (for example `hc-eu-redirect`)
  with a `CNAME` file containing `hypothesisconsulting.eu` and an `index.html` that redirects
  to https://hypothesisconsulting.fi/. Give the .eu domain the same A, AAAA and www CNAME records
  as above, and verify it in GitHub the same way. This gives HTTPS on .eu too.
