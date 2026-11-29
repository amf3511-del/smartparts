# SmartParts website

The public company website for SmartParts. It is separate from the SmartParts app and does not touch the app's code or database.

Plain HTML, CSS and JavaScript. No build step, no packages.

## Pages

| Page | File |
|---|---|
| Home | `index.html` |
| About us | `about.html` |
| Services | `services.html` |
| Product features | `features.html` |
| Demo | `demo.html` (interactive simulation with the demo catalog) |
| Contact us | `contact.html` |
| Not found | `404.html` |

## The only file to edit: `assets/config.js`

| Setting | What to put |
|---|---|
| `email` | Your domain email, after you have sent and received a test email |
| `liveAppUrl` | The live app link, only if visitors can use it |
| `githubUrl` | Only if the repository is public |
| `videoEmbedUrl` | A YouTube embed link, if you record a demo video |
| `teamEmails` | Each member's own email, shown on the Contact page |

Empty values are hidden from visitors. On your own computer (localhost or a file), a yellow note lists what is still empty. Visitors never see it.

## Publish on Hostinger (domain + hosting + email in one place)

1. Buy a web hosting plan that includes a free domain and email (check the plan details before paying). Pick the domain name the team agreed on.
2. hPanel → **Websites** → your site → **File manager** → open `public_html`.
3. Delete the default `default.php` (or `index.php`) if there is one.
4. Upload **everything inside** this folder (the `.html` files and the `assets` folder), not the folder itself. `index.html` must sit directly in `public_html`.
5. hPanel → **Security** → **SSL** → make sure SSL is active, so the site opens with `https://`.
6. hPanel → **Emails** → create `info@yourdomain`. Send a test email to it and reply from it.
7. Edit `assets/config.js` in the File manager: add `email` and `teamEmails`. Save.
8. Open `https://yourdomain/contact.html` and click each email to check it opens the right address.

## Or: GitHub Pages (free hosting) + a domain from Namecheap

1. Create a new **public** repository, for example `smartparts-website`, and upload the contents of this folder.
2. Repository **Settings → Pages** → Source: `main` branch, `/ (root)` → Save.
3. In the same page, under **Custom domain**, type `www.yourdomain.com` → Save.
4. At Namecheap → Domain → **Advanced DNS**, add:
   - `CNAME` record: host `www`, value `<your-github-username>.github.io`
   - Four `A` records for host `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
5. Wait for the DNS check in GitHub Pages to pass, then tick **Enforce HTTPS**.
6. Email: use a mail service for your domain (for example Zoho Mail's free plan, or Namecheap Private Email) and add the MX records it gives you.
7. Then do steps 7–8 of the Hostinger list.

## Before you submit

- [ ] The site opens at `https://` on your custom domain
- [ ] All six pages open from the menu, on a phone too
- [ ] The demo runs from choosing a car to "Delivered"
- [ ] The email shown on the site works
- [ ] Every team email on the Contact page is correct
- [ ] The yellow team note is gone (all settings filled in)
