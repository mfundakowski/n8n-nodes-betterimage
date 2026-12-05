# n8n-nodes-betterimage

An [n8n](https://n8n.io) community node for [betterimage.io](https://betterimage.io):
render social cards and Open Graph images from your saved templates, or build
signed image URLs that go straight into an `og:image` tag.

You design the card once in the betterimage.io editor and save it as a
template. In a workflow, this node fills in the text and the pictures that
change per image (a post title, a product name and photo, a price), while the
layout, fonts and colours stay locked to the template.

## Installation

In n8n: **Settings > Community Nodes > Install**, then enter
`n8n-nodes-betterimage`. See n8n's
[community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Create a free account on [betterimage.io](https://betterimage.io/users/register).
2. Create an API key under **Account settings > API**. It looks like `bi_<keyId>_<secret>`.
3. In n8n, add a **betterimage.io API** credential and paste the key.

The free tier renders 25 watermarked images a month. Paid plans remove the
watermark and raise the quota; they are listed on the
[API page](https://betterimage.io/api).

## Operations

| Operation | What it does | Quota |
| --- | --- | --- |
| Render Image | Renders a saved template with new fields and returns the PNG as binary data, plus whether it is watermarked and how many images are left this month. | One image per call, 1x or 2x alike |
| Create Signed URL | Builds a signed image URL and the ready `og:image` / `twitter:image` meta tags. Nothing is rendered until the URL is first fetched. | One image per uncached fetch |
| List Templates | Your saved templates, with the fields each one takes. | Free |
| Get Usage | Your plan and this month's quota: used, remaining, reset date. | Free |

Fields: title, description, tag, author, footer, rating, price, price was,
price note, badge, and the picture URLs (image, second image, logo,
background), which are fetched by betterimage.io and drawn in the template's
own slots. Leave a field out to keep the template's text.

Options: output size (link preview 1200x630, YouTube 1280x720, square,
portrait, story, Pinterest pin) and 2x retina.

## Examples

- **A card for every new blog post.** RSS Feed Trigger > betterimage.io
  (Render Image, title from the post) > upload the PNG to your CMS or storage.
- **Catalogue images.** Read products from a sheet > betterimage.io
  (Render Image, with name, price and image URL per row) > save each file.
- **og:image without hosting files.** Create Signed URL per page and write
  the returned `url` into the page's `og:image` field in your CMS.

The node is also usable as a tool by n8n AI agents.

## Compatibility

Built with the `@n8n/node-cli` tooling, n8n nodes API version 1, no runtime
dependencies.

## Resources

- [API documentation](https://betterimage.io/api)
- [Template editor](https://betterimage.io/editor)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## License

[MIT](LICENSE)
