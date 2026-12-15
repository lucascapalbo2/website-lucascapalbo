# Proposal

## Why

lucascapalbo.com should feel like Lucas, not like a résumé and not like the default AI site (dark field, glow, a mesh, a wall of logos). The work is the life: Nubank, the things he ships alone, the years before. A visitor should meet a person and then be able to go deep. Scale numbers are detail, not the headline.

## What Changes

- A new public website in its own folder, after this spec. The template's stack may be kept, replaced, or thrown out. The backoffice shell does not come along.
- A front door that is him: name, voice, and a way into a large portfolio.
- Pieces of work as chapters he can keep adding (Nubank, Ajudme, Couvert, earlier years), written as stories he would tell, not as case-study forms.
- Motion and space with a point of view. Abstract 3D is allowed only when it is his, never as a stand-in for "this site is about AI".
- No accounts and no login.

## Capabilities

### New Capabilities

- `portfolio-visit`: A public visit to lucascapalbo.com with no authentication, a stable wayfinding bar, and a front door that names the person and the work.
- `work-piece`: A chapter of his work that can be opened and read in his voice. Numbers may appear inside the story. They are not the title.
- `interface-motion`: One descending scroll. Motion may be spatial and must be original. The visitor does not play a world, and the site must not be recognizable as a reference.

### Modified Capabilities

- None. This repository has no existing specs. The template app is not the product being changed.

## Impact

- Planning now lives in `/Users/lucascapalbo/Documents/GitHub/website-lucascapalbo`. That folder is a copy of the template without git. The template repository no longer has this change.
- The new app does not reuse Firebase Auth, the sidebar shell, or private routes.
- The résumé is source material, not the layout. Voice wins over a list of metrics.
- The visit is one scroll. Motion can be spatial, and it has to be original. References are for the feeling (type in front, scroll as the way you move), not for the objects. No walkable world, no copied scene.
