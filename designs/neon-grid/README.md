# Neon Grid

A dark room with a grid for a floor, and slabs of dark glass standing on it. The pointer is the visitor's presence: whatever it comes near lights up, and the floor lines between the two light as a path. There is one colour of light. Full brief: [060-neon-grid](../../briefs/060-neon-grid.md).

## What a visitor does

- **Watches the room power up.** Floor lines switch on one by one from the horizon forward, the outline of the name's slab traces alight, and its type comes on. It takes under three seconds.
- **Moves.** A slab starts to answer from 300px away. The edge nearest the pointer is the brightest. Light comes up in 200ms and dies in 600ms, so it trails a little.
- **Hovers.** The module steps forward one rank and its contents come on. Jobs in the stack light one at a time, and the pane of a project widens.
- **Clicks to hold.** A held module comes to the front, opens as far as its text needs and stays, so it can be read, scrolled and selected. Escape, the cross or a click elsewhere lets go.
- **Hovers a skill.** The jobs and projects that mention it pulse, and light runs to them along the floor. A line under the skills says the same in words. Hovering a job lights its skills.

If nobody moves for six seconds the light goes for a slow walk round the room.

By keyboard, Tab goes through the modules in reading order. Focus counts as approach, Enter holds, Enter or Escape lets go.

## What it shows

| Module | Where it stands | Comes from | Not there when |
| :--- | :--- | :--- | :--- |
| About | nearest, in the middle | `basics.name`, `label`, `location`, the first sentence of `summary`. Held: the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`), `next`, `sideProject` | always there |
| Experience | middle rank, left: a stack of slabs | `work` | there are no jobs |
| Projects | middle rank, right: panes side by side | `projects` | there are none |
| Skills | far, left | `skills`, one outlined tag for each keyword | there are none |
| Education | far, middle | `education`, two lines for each | there is none |
| Contact | far, right | `basics.email`, `url`, `profiles`, as outlined keys | all are empty |

- **More than five jobs or six projects:** the rest wait behind one more slab ("10 earlier"). Holding it deals them out into a scrolling list.
- **An empty rank:** the modules that are left spread out again. With no jobs and no projects, the far rank moves up.
- **A long name** widens its slab to 80% of the screen, then the type gets smaller, then it wraps.
- **A name in a right-to-left script** mirrors the room.
- **What counts as mentioning a skill:** the skill, or a word of it that is not a common one ("design", "project", "team"), found in the job's or project's own text. If nothing is found, nothing pulses.

`basics.image` is not used: the room has no pictures.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `contact` | Which modules stand in the room. The order is fixed. About is always there. |
| `colors.light` | a hex colour, `#rgb` or `#rrggbb` | The one colour of light. |
| `colors.room`, `colors.slab`, `colors.line` | a hex colour | The dark, the glass, and the resting grid and outlines. |
| `drift` | 0 to 60 | Seconds the floor takes to move by one line. `0` keeps it still. |
| `tilt` | 0 to 6 | How far the view leans with the pointer, in degrees. `0` turns it off. |

## Widths

- **Desktop (from 1000px):** the room on one screen, with no scrolling.
- **Tablet (640px and up, held upright):** the same room seen from higher up, so the three ranks stand one above the other. Project panes stand two across. Dragging a finger moves the light, a tap holds.
- **Phone:** one file of slabs going up the screen. Scrolling walks along it. Each slab rises as it is approached, and scrolling on lights its jobs in turn. A tap holds the near slab, or walks to one further off.
- **A window less than 560px high,** and any page without scripts or 3D: every module flat, in one column, with everything open.

With reduced motion the floor is still, the view does not lean, nothing plays by itself and light switches without a trail.

## Files

`model.js` turns the résumé into modules. `room.js` is the one loop: it places, moves and lights everything. `floor.js` draws the grid in the same camera as the slabs.

Fonts: Rajdhani, Exo 2 and Share Tech Mono (all SIL Open Font License), loaded at build time and served from your own site.

## Not done yet

- **Skills and jobs are linked by their words.** A résumé has no field that says which job used which skill, so a link the text does not mention is missed, and a shared word can suggest one that is loose. That is why the line says "mentioned in".
- **Held jobs and projects open inside their module,** as a list beside or above the text. The brief has the single slab pinned by itself.
- **Hovering is not reading everything:** a hovered module shows the short form, and long text is cut. Holding it shows the whole.
- On a phone the pulses between skills and jobs cannot be seen, because the modules stand one behind the other. The line of words under the skills is there instead.
- Module titles and hints are in English for every résumé. Scripts the three fonts lack use the visitor's own typeface, with the same glow.
