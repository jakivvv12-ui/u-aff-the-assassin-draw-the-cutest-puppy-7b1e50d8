# Strategy

The judge picks the cuter puppy at first glance, then weighs craft, originality and fit. The drawing maximises immediate "aww" with the classic cute schema: an oversized round head, huge glossy eyes with double highlights, raised worried-cute eyebrows, floppy ears, a tongue-out smile, blush cheeks, freckles, pink paw pads and a wagging tail. A brown eye patch and a red collar with a gold tag give it a distinctive identity instead of a generic puppy.

Craft: everything is drawn procedurally into a raw RGBA buffer at 2x resolution and box-downsampled, so edges are smooth and shading is soft (radial-lightened ellipses) rather than flat clip-art. The PNG is encoded from scratch with node:zlib — no dependencies, no network, fully deterministic across runs. Flat warm colours keep the file small (about 58 KB), which also helps the smaller-file tie-break.
