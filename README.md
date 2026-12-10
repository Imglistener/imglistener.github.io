# imgwatcher portfolio

Plain HTML, CSS and JavaScript. No build step and no external requests.

## Publish on GitHub Pages

1. Create a repository (for example `portfolio`) and push this folder's contents to its `main` branch.
2. In the repository, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

The site appears at `https://<username>.github.io/portfolio/`. All paths are relative, so it also works from a
`<username>.github.io` repository or a custom domain.

## Edit

| What | Where |
| --- | --- |
| Projects, text, links, contact | `index.html` |
| Game screenshots and clips | `VIEWS` in `js/main.js`, files in `assets/game/` |
| Toolkit cards and battle balance | `js/backlog.js` |
| Colours and fonts | top of `css/style.css` |

To add a project, add a section with `data-img`, `data-color`, `data-title`, `data-lede` and `data-links` like the
others, then a card in `#hand` that links to its id. The card fills its panel from that section.

## Credits

Fonts: Grenze Gotisch (Omnibus-Type) and Atkinson Hyperlegible Next (Braille Institute), SIL Open Font License.
Game screenshots contain third-party and placeholder assets, credited on the
[game's page](https://imgwatcher.itch.io/project-ventureville).
