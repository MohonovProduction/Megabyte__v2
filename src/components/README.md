# Atomic component structure

- `atoms/` — indivisible UI controls and visual primitives without domain logic.
- `molecules/` — small reusable compositions of atoms with a single responsibility.
- `home/` — page-level organisms that connect molecules to stores and interaction logic.
- `layout/` — application templates shared by routes.

Pages compose organisms and pass page data. Stores and composables own state and behavior; visual variants belong to tokens and component classes.
