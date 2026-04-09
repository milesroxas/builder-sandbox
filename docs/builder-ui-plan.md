# Builder UI Implementation Plan — Webflow-Like Experience

**Version 1.0 — April 2026**
**Companion to: Visual Composition Builder Architecture Specification v2.0**

---

## 1. Goal

Deliver a Webflow-caliber visual builder experience inside Payload CMS v3. Designers should be able to compose pages by selecting elements, dragging them into position, editing style props through an inspector, and seeing live preview updates — all without writing code.

This plan covers only the `builder-ui` package and its integration points with Payload. It does not revisit the domain model, AST, renderer, or sync CLI — those are defined in the architecture spec.

---

## 2. Library Decisions

### 2.1 Drag and Drop — `@dnd-kit/react` (v0.3.x) + `@dnd-kit/helpers`

The new `@dnd-kit/react` package replaces the older `@dnd-kit/core` + `@dnd-kit/sortable` combination. It uses `DragDropProvider` instead of `DndContext`, and `useDraggable` / `useDroppable` hooks from `@dnd-kit/react`. The API is simpler and the library is framework-agnostic at its core (`@dnd-kit/dom` under the hood).

**Why not stay on `@dnd-kit/core` v6?** The maintainer has published a migration guide from core to react and the new package is where active development is happening. At 0.3.x it's pre-1.0 but actively maintained with releases through February 2026. The Puck editor (a production page builder) uses dnd-kit successfully for multi-column drag-and-drop across flex and grid containers — the same use case we have.

**Risk mitigation:** Pin to `0.3.x`. The API surface we need (draggable, droppable, sortable, collision detection, drag overlay) is stable. If a breaking change lands before 1.0, the migration surface is small — hooks and a provider, not deep framework integration.

**Usage in our system:**
- Layer tree: `useSortable` for reordering nodes within and across parent containers
- Canvas: `useDroppable` on each rendered node to accept insertions from the Add panel
- Slot targeting: Custom collision detection to identify which slot a dragged element is over
- Drag overlay: Custom overlay component showing a ghost of the dragged element

### 2.2 Inspector & UI Controls — `radix-ui` (v1.4.x unified package)

Radix Primitives are now available as a single `radix-ui` package (since February 2026) instead of individual `@radix-ui/react-*` packages. Import like `import { Dialog as DialogPrimitive } from "radix-ui"`.

**Components we'll use:**
- `Accordion` — style group sections (layout, size, space, surface, typography, grid, visibility)
- `Popover` — color picker, token picker, spacing control detail views
- `Select` — token dropdowns, enum prop selectors
- `Tabs` — switching between style / content / slot inspectors
- `Tooltip` — everywhere in the dense UI
- `Dialog` — save-as-asset flow, template picker, publish confirmation
- `DropdownMenu` — node context menus (duplicate, delete, wrap, extract)
- `Slider` — numeric values (opacity, line-clamp, grow/shrink)
- `Toggle` / `ToggleGroup` — breakpoint selector, boolean toggles
- `ScrollArea` — layer tree, component library scrolling
- `Collapsible` — expandable tree nodes

**Styling:** All Radix primitives are unstyled. We'll style them with vanilla-extract (already in the stack per the architecture spec) using CSS custom properties for theming consistency with the Payload admin shell.

### 2.3 Panel Layout — `react-resizable-panels` (v4.9.x)

Now at v4.9 with renamed APIs: `PanelGroup` → `Group`, `Panel` stays `Panel`, `PanelResizeHandle` → `Separator`. Supports pixel and percentage sizing, collapsible panels, keyboard accessibility, and `preserve-pixel-size` resize behavior. The `Separator` component follows WAI-ARIA separator role conventions.

**Layout structure:**
```
┌─────────────────────────────────────────────────────────┐
│ Toolbar (top bar — fixed, not resizable)                │
├──────────┬──────────────────────────┬───────────────────┤
│ Left     │ Canvas                   │ Right             │
│ Panel    │ (preview iframe)         │ Panel             │
│          │                          │                   │
│ - Tree   │                          │ - Inspector       │
│ - Add    │                          │ - Style           │
│ - Assets │                          │ - Content         │
│          │                          │ - Slots           │
├──────────┴──────────────────────────┴───────────────────┤
│ Canvas bar (breakpoints, breadcrumbs, undo/redo)        │
└─────────────────────────────────────────────────────────┘
```

Both side panels are collapsible. Double-clicking a separator resets that panel to its default size (built into v4.5+). Panel sizes persist via Payload's user preferences API.

### 2.4 Canvas Overlays — `@floating-ui/react` (v0.27.x)

Used for positioning floating UI elements relative to selected nodes on the canvas. The canvas runs in an iframe, so we'll use `@floating-ui/react` in the parent frame to position overlays based on bounding rects communicated via postMessage from the iframe.

**Usage:**
- Selection outlines and resize handles positioned over the iframe
- Spacing visualizers (margin/padding indicators) on hover
- Contextual toolbars (quick actions for selected node)
- Breadcrumb popovers showing ancestry

### 2.5 Command Palette — `cmdk` (v1.x)

The `cmdk` package by Paco Coursey. Unstyled, composable, accessible. Requires React 18+. Supports fuzzy search via `command-score`, grouping, and nested pages.

**Usage:**
- Quick-add: `Cmd+K` → search primitives and code components by name → insert at selected node
- Quick-navigate: search pages and assets by name
- Quick-action: common operations (duplicate, delete, wrap in container, extract as asset)

### 2.6 What We Do Not Use

- **No full component library** (MUI, Chakra, Ant). The builder chrome must be information-dense and tool-like. Radix primitives + vanilla-extract gives us the control needed.
- **No Payload's built-in field UI** for the builder surface. Payload's `@payloadcms/ui` components (Button, ReactSelect, TextInput, etc.) are designed for form-based document editing, not for a dense visual builder. We will use `@payloadcms/ui` only for integration points that must look native to Payload: the document list view, the toolbar publish/save buttons, and user-facing settings. The builder canvas, tree, and inspector use our own components.
- **No separate state management library** (Redux, Zustand). The AST is the single source of truth. React state + context + the `useASTMutations` hook is sufficient. Undo/redo is an AST snapshot stack, not a state management concern.

---

## 3. Payload Integration Strategy

### 3.1 Custom Root View

The builder is a custom root view registered in `payload.config.ts`. This gives us full control over the page layout — no Payload chrome (sidebar, header) interfering with the three-panel builder layout.

```typescript
// apps/cms/src/payload.config.ts (relevant excerpt)
admin: {
  components: {
    views: {
      builder: {
        Component: '/features/builder/builder-view',
        path: '/builder/:compositionId',
      },
    },
  },
}
```

The builder view is a Server Component that loads the composition data via Payload's Local API, then renders a Client Component shell that owns the builder state.

### 3.2 Custom Document View for Pages

When editing a Page document, the default Edit View is replaced with a split: metadata fields (title, slug, SEO) stay in a standard Payload form, and a "Open in Builder" button navigates to the custom root view for the page's composition.

```typescript
// pages collection config (relevant excerpt)
admin: {
  components: {
    views: {
      edit: {
        default: {
          Component: '/features/pages/page-edit-view',
        },
      },
    },
    edit: {
      beforeDocumentControls: ['/features/pages/open-builder-button'],
    },
  },
}
```

### 3.3 Using `@payloadcms/ui` Hooks

Within the builder's Client Components, we use Payload's hooks for auth and config context:

```typescript
import { useAuth, useConfig } from '@payloadcms/ui'
```

- `useAuth` — get current user and role for access control decisions (hide style controls for content editors)
- `useConfig` — get server URL for preview iframe origin

All imports use the flat `@payloadcms/ui` entry point. No subpath imports.

### 3.4 Custom Providers

A `BuilderProvider` is registered via `admin.components.providers` to inject builder-specific context (AST state, selection, undo stack) into the React tree without conflicting with Payload's own providers.

```typescript
admin: {
  components: {
    providers: ['/features/builder/builder-provider'],
  },
}
```

### 3.5 Saving and Loading

The builder saves composition data through Payload's REST API (not the Local API, since the builder runs as a Client Component). Save is debounced (auto-save every 3 seconds after last mutation). Manual save via `Cmd+S`. The composition collection uses Payload's draft system — `versions: { drafts: true }`.

---

## 4. Builder UI Architecture

### 4.1 State Model

```typescript
// packages/builder-ui/src/state/builder-state.ts

type BuilderState = {
  ast: BuilderAST
  selectedNodeId: NodeId | null
  hoveredNodeId: NodeId | null
  activeBreakpoint: BreakpointKey
  leftPanel: 'tree' | 'add' | 'assets' | 'components'
  rightPanel: 'style' | 'content' | 'slots' | 'variants'
  isDirty: boolean
  undoStack: BuilderAST[]
  redoStack: BuilderAST[]
}
```

This is held in a single `useReducer` inside `BuilderProvider`. The reducer only accepts AST mutation actions — every user interaction (drag, style change, content edit) is expressed as an AST transform.

### 4.2 AST Mutation Actions

```typescript
type ASTAction =
  | { type: 'INSERT_NODE'; parentId: NodeId; index: number; node: Node }
  | { type: 'REMOVE_NODE'; nodeId: NodeId }
  | { type: 'MOVE_NODE'; nodeId: NodeId; newParentId: NodeId; index: number }
  | { type: 'UPDATE_CONTENT'; nodeId: NodeId; content: Record<string, unknown> }
  | { type: 'UPDATE_STYLE'; nodeId: NodeId; group: StyleGroup; props: Record<string, unknown> }
  | { type: 'UPDATE_PROPS'; nodeId: NodeId; props: Record<string, unknown> }
  | { type: 'UPDATE_SLOT'; nodeId: NodeId; slotKey: string; children: Node[] }
  | { type: 'SET_VARIANT'; nodeId: NodeId; variantKey: string }
  | { type: 'WRAP_IN'; nodeIds: NodeId[]; wrapper: PrimitiveKey }
  | { type: 'UNWRAP'; nodeId: NodeId }
  | { type: 'DUPLICATE_NODE'; nodeId: NodeId }
  | { type: 'REPLACE_AST'; ast: BuilderAST }  // for undo/redo
  | { type: 'SELECT_NODE'; nodeId: NodeId | null }
  | { type: 'HOVER_NODE'; nodeId: NodeId | null }
  | { type: 'SET_BREAKPOINT'; breakpoint: BreakpointKey }
```

### 4.3 Component Hierarchy

```
BuilderView (Server Component — loads data)
└── BuilderShell (Client Component — owns state)
    ├── Toolbar
    │   ├── SaveButton (uses @payloadcms/ui Button style)
    │   ├── PublishButton
    │   ├── BreakpointSelector
    │   └── UndoRedoControls
    ├── PanelLayout (react-resizable-panels)
    │   ├── LeftPanel
    │   │   ├── NodeTree (layer tree — derived from AST)
    │   │   ├── AddPanel (primitives + code components)
    │   │   └── AssetPanel (reusable assets)
    │   ├── CanvasPanel
    │   │   ├── CanvasBar (breadcrumbs, zoom)
    │   │   ├── PreviewIframe
    │   │   └── CanvasOverlays (selection outline, spacing viz)
    │   └── RightPanel
    │       ├── StyleInspector (per-group accordion)
    │       ├── ContentInspector (per-field controls)
    │       ├── SlotInspector (slot children management)
    │       └── VariantInspector (variant picker)
    └── CommandPalette (cmdk — floating, triggered by Cmd+K)
```

---

## 5. Webflow Feature Parity Map

This section maps specific Webflow UX patterns to our implementation approach.

### 5.1 Navigator (Layer Tree)

**Webflow behavior:** A panel (shortcut: Z) showing the element hierarchy. Elements can be reordered by dragging. Clicking selects the element on the canvas. Nested elements are collapsible. Each node shows its type icon and element label.

**Our implementation:**
- `NodeTree` component renders a recursive tree derived from the current AST
- Each `NodeTreeItem` is a `useSortable` droppable/draggable from `@dnd-kit/react`
- Clicking a tree item dispatches `SELECT_NODE` which updates both the inspector and sends a `NODE_SELECT` postMessage to the preview iframe
- Collapse state is ephemeral (not stored in AST) — held in a `Set<NodeId>` in local state
- Drag validation: `onDragOver` checks the target node's `allowedChildren` constraint from the primitive/component definition before allowing the drop
- Visual indicators: drop line above/below for reorder, highlight for nest-into

### 5.2 Add Panel (Element Library)

**Webflow behavior:** The Add panel (shortcut: A) provides elements, layouts, and components organized by category. Dragging an element from the panel to the canvas inserts it.

**Our implementation:**
- Three tabs: Primitives, Components, Assets
- Each item is a `useDraggable` element from `@dnd-kit/react`
- Dragging from the Add panel creates a new node with default content/props from the definition's `defaultContent` / `defaultProps`
- Drop targets on the canvas iframe are communicated via postMessage — the iframe reports which node and drop position the pointer is over
- Alternatively, clicking an item in the Add panel inserts it as the last child of the currently selected node (or at root if nothing is selected)
- Items show `previewImage` thumbnails when available, category grouping, and a search filter

### 5.3 Canvas

**Webflow behavior:** The canvas shows the live page. Clicking selects elements. Hovering shows outlines. Selected elements show a blue outline and a breadcrumb bar. The canvas respects breakpoint selection.

**Our implementation:**
- The canvas is a `<iframe>` pointing to the Next.js preview route
- The preview route uses `usePreviewSync` to receive AST updates via postMessage and renders using the shared `RenderNode`
- Inside the iframe, every rendered node has a `data-node-id` attribute
- A thin script inside the iframe listens for mouse events and sends `NODE_HOVER` and `NODE_CLICK` messages back to the parent with the `nodeId` and the element's bounding rect
- In the parent frame, `@floating-ui/react` positions overlay elements (selection outline, breadcrumb bar, spacing indicators) based on the reported bounding rects
- Breakpoint changes resize the iframe width and send a `BREAKPOINT_CHANGE` message

**Canvas overlay rendering:**
```typescript
// Simplified — selection outline positioned via floating-ui
const { refs, floatingStyles } = useFloating({
  strategy: 'fixed',
  placement: 'top-start',
  middleware: [offset({ mainAxis: 0, crossAxis: 0 })],
})

// Update reference to the bounding rect reported from the iframe
useEffect(() => {
  if (selectedRect) {
    refs.setPositionReference({
      getBoundingClientRect: () => selectedRect,
    })
  }
}, [selectedRect])
```

### 5.4 Style Panel (Inspector)

**Webflow behavior:** The right panel shows style controls organized by category: Layout (display, flexbox, grid), Spacing (margin, padding), Size (width, height), Typography, Backgrounds, Borders, Effects. Controls are contextual — you see flexbox controls only when display is flex.

**Our implementation:**
- The `StyleInspector` renders a Radix `Accordion` with one section per `StyleGroup`
- Which groups are visible depends on the selected node's `StyleContract.allowedGroups`
- Each group renders controls for its properties from `StyleProps`
- Every control supports responsive values via a `ResponsiveToggle` — a `ToggleGroup` showing breakpoint icons. When a breakpoint is selected, the control edits the value for that breakpoint
- Token-based controls (colors, spacing, radii, shadows) use a `TokenPicker` popover that shows the available token values with visual previews
- Locked values from `StyleContract.locked` are shown but disabled
- Changes dispatch `UPDATE_STYLE` immediately — no save step. The AST updates, postMessage sends to the iframe, and the preview re-renders

**Control components:**

| Style Group | Controls |
|---|---|
| Layout | Display select, Direction toggle group, Justify/Align visual pickers, Wrap toggle, Gap token picker |
| Size | Width/Height/Min/Max with token picker + special values (auto, full, fit, screen), Grow/Shrink toggles |
| Space | Visual box model control — click a side to edit padding/margin with token picker |
| Surface | Background color picker, Border controls (color, width, style, radius), Shadow picker, Opacity slider |
| Typography | Text style token picker, Text color picker, Alignment toggle group, Line clamp number input, Decoration select |
| Grid | Columns/Rows text input, Gap token pickers, Auto-flow select, Place-items select |
| Visibility | Hidden boolean toggle, Overflow selects |

### 5.5 Breadcrumb Navigation

**Webflow behavior:** When an element is selected, breadcrumbs above the canvas show the full ancestry. Clicking a breadcrumb selects that ancestor.

**Our implementation:**
- The `CanvasBar` computes the ancestry path from the AST by walking from root to the selected node
- Each breadcrumb is clickable — dispatches `SELECT_NODE` for that ancestor
- Positioned above the canvas, inside the `CanvasPanel` but outside the iframe

### 5.6 Quick Find (Command Palette)

**Webflow behavior:** Quick Find lets you locate elements, components, layouts, pages, collections, and apps. Triggered by a keyboard shortcut.

**Our implementation:**
- `cmdk` rendered as a `Command.Dialog` triggered by `Cmd+K`
- Pages group: search pages by title/slug — navigates to that page's builder view
- Primitives group: search primitives by label/category — inserts at selected node
- Components group: search code components — inserts at selected node
- Assets group: search assets by name — inserts asset reference at selected node
- Actions group: common operations — duplicate, delete, wrap, unwrap, extract as asset
- `shouldFilter={false}` with custom scoring that prioritizes recently used items

### 5.7 Responsive Preview

**Webflow behavior:** Breakpoint icons in the top bar switch the canvas to different device widths. Styles can be set per breakpoint with cascade (desktop → tablet → mobile).

**Our implementation:**
- Breakpoint selector as a `ToggleGroup` in the `CanvasBar`
- Selecting a breakpoint resizes the iframe container width to the breakpoint's pixel value
- The `ResponsiveToggle` on each style control updates which breakpoint value is being edited
- The `resolveStyleProps` function in the renderer already handles responsive cascade via CSS custom property fallback chains

### 5.8 Undo / Redo

**Webflow behavior:** Cmd+Z / Cmd+Shift+Z. Undo/redo icons in the canvas bar.

**Our implementation:**
- Every AST-mutating action pushes the current AST onto the undo stack before applying the mutation
- Undo pops from undo stack, pushes current to redo stack, and dispatches `REPLACE_AST`
- Redo pops from redo stack, pushes current to undo stack, and dispatches `REPLACE_AST`
- Stack is capped at 50 entries to limit memory
- Keyboard shortcuts registered at the `BuilderShell` level

### 5.9 Component Canvas (Asset Editing)

**Webflow behavior:** The Component Canvas is a focused space for editing components outside the context of a page. Changes affect every instance of that component.

**Our implementation:**
- Assets have their own builder view at `/admin/builder/asset/:assetId`
- Same `BuilderShell`, but operating on an `AssetComposition` instead of a `PageComposition`
- Preview iframe renders just the asset's AST in isolation
- Exposed bindings are editable in the inspector when the asset root node is selected

---

## 6. Implementation Phases

These phases extend the architecture spec's Phase 1 and Phase 2 with builder-UI-specific milestones.

### Phase A — Shell and Panels (2 weeks)

**Goal:** The builder opens, shows three resizable panels, loads a composition, and renders it in the preview iframe.

**Tasks:**
1. Register the builder custom root view in `payload.config.ts`
2. Create `BuilderView` server component that loads composition via Local API
3. Create `BuilderProvider` with `useReducer` holding `BuilderState`
4. Create `BuilderShell` with `react-resizable-panels` three-panel layout
5. Create `PreviewIframe` that points to the Next.js preview route
6. Wire up `postMessage` bridge: `BuilderShell` sends `AST_UPDATE` on state change, preview route receives and renders via `RenderNode`
7. Create `Toolbar` with placeholder save button using `@payloadcms/ui` Button
8. Persist panel sizes to Payload user preferences via `usePreferences` hook

**Exit criteria:** Opening a page in the builder shows the composition rendered in the preview iframe. Panels resize. Collapsing and expanding panels works. Panel sizes persist across sessions.

### Phase B — Layer Tree and Selection (2 weeks)

**Goal:** Designers can see, navigate, and select elements using the layer tree and canvas.

**Tasks:**
1. Create `NodeTree` component that recursively renders the AST as a collapsible tree
2. Create `NodeTreeItem` with type icon, label, expand/collapse toggle
3. Wire selection: clicking a tree item dispatches `SELECT_NODE`, which updates inspector context and sends `NODE_SELECT` postMessage to iframe
4. Inside the iframe preview, add event listeners that report `NODE_CLICK` and `NODE_HOVER` with bounding rects via postMessage
5. Create canvas overlay layer using `@floating-ui/react` for selection outline (blue border) and hover outline (gray border)
6. Create `CanvasBar` with breadcrumb navigation computed from AST ancestry
7. Create `BreakpointSelector` as a `ToggleGroup` that resizes the iframe

**Exit criteria:** Clicking a node in the tree selects it on the canvas (blue outline). Clicking a node on the canvas selects it in the tree (scrolls into view, highlights). Hovering shows a gray outline. Breadcrumbs show ancestry and are clickable. Breakpoint selector resizes the canvas.

### Phase C — Style Inspector (3 weeks)

**Goal:** Designers can edit style props for selected nodes through a visual inspector.

**Tasks:**
1. Create `StyleInspector` with a Radix `Accordion` — one section per `StyleGroup`
2. Filter visible groups by the selected node's `StyleContract.allowedGroups`
3. Create `ResponsiveToggle` component — shows breakpoint icons, tracks which breakpoint value is being edited
4. Create `TokenPicker` popover — shows available token values with color swatches / spacing previews
5. Create control components for each group:
   - `DisplayControl`, `DirectionControl`, `AlignControl`, `JustifyControl`, `WrapControl`, `GapControl`
   - `WidthControl`, `HeightControl`, `GrowShrinkControl`
   - `BoxModelControl` (visual padding/margin editor)
   - `BackgroundControl`, `BorderControl`, `RadiusControl`, `ShadowControl`, `OpacityControl`
   - `TextStyleControl`, `TextColorControl`, `TextAlignControl`, `LineClampControl`
   - `GridColumnsControl`, `GridGapControl`
   - `VisibilityControl`, `OverflowControl`
6. Wire each control to dispatch `UPDATE_STYLE` on change
7. Show locked values as disabled
8. Show role-based restrictions (content editors see no style controls)

**Exit criteria:** Selecting a node shows its style controls in the inspector, scoped to its `StyleContract`. Changing a value updates the preview iframe in real time. Responsive values can be set per breakpoint. Locked values are visible but not editable.

### Phase D — Content Inspector and Props (1 week)

**Goal:** Designers can edit content fields for primitives and props for code components.

**Tasks:**
1. Create `ContentInspector` that reads the selected node's `contentSchema` (for primitives) or `propsSchema` (for code components) from the registry
2. Create field renderers for each `BuilderField` type:
   - `StringFieldControl` — text input, with multiline textarea variant
   - `NumberFieldControl` — number input with min/max
   - `BooleanFieldControl` — Radix toggle
   - `EnumFieldControl` — Radix Select
   - `ImageFieldControl` — Payload media selector integration
   - `LinkFieldControl` — URL input with page picker
   - `RichTextFieldControl` — minimal rich text editor (bold, italic, links)
   - `ArrayFieldControl` — repeatable field group with add/remove/reorder
3. Wire changes to dispatch `UPDATE_CONTENT` or `UPDATE_PROPS`

**Exit criteria:** Selecting a heading primitive shows text and level fields. Editing text updates the preview. Selecting a code component shows its props schema as form controls.

### Phase E — Drag and Drop (3 weeks)

**Goal:** Designers can drag elements from the Add panel to the canvas, reorder elements in the tree, and drag elements between containers.

**Tasks:**
1. Set up `DragDropProvider` from `@dnd-kit/react` wrapping the `BuilderShell`
2. Make `NodeTreeItem` sortable via `useSortable` — reorder within parent, move across parents
3. Create `AddPanel` with `useDraggable` items for each primitive and code component
4. Implement drop zone validation:
   - Check `allowedChildren` constraint from the target node's definition
   - Check `allowedChildKinds` from slot definitions for code components
   - Prevent nesting `AssetReferenceNode` inside slots
5. Create visual drop indicators:
   - Horizontal line between nodes for reorder position
   - Highlight container for nest-into
   - Highlight slot regions on code components
6. Implement `DragOverlay` showing a ghost of the dragged element
7. Wire drop events to dispatch `INSERT_NODE` (from Add panel) or `MOVE_NODE` (from tree reorder)
8. Support cross-iframe drag: pointer events on the iframe are intercepted by a transparent overlay in the parent frame, with position mapping via bounding rects from postMessage

**Exit criteria:** Dragging a primitive from the Add panel to the tree inserts it at the drop position. Dragging a tree node reorders it. Dragging into an invalid target shows a "not allowed" indicator. Drag overlay follows the cursor.

### Phase F — Command Palette and Quick Actions (1 week)

**Goal:** Designers can use Cmd+K to quickly find and insert elements, navigate pages, and run common actions.

**Tasks:**
1. Install `cmdk` and create `CommandPalette` component with `Command.Dialog`
2. Register `Cmd+K` keyboard shortcut at the `BuilderShell` level
3. Create command groups: Primitives, Components, Assets, Pages, Actions
4. Wire insert commands to dispatch `INSERT_NODE` at the selected position
5. Wire action commands (duplicate, delete, wrap, unwrap) to their respective AST actions
6. Add recent items tracking (last 10 inserted items shown at top)

**Exit criteria:** Cmd+K opens the palette. Typing filters results. Selecting a primitive inserts it. Selecting an action executes it.

### Phase G — Slot Inspector and Variants (1 week)

**Goal:** Designers can manage code component slots and select variants.

**Tasks:**
1. Create `SlotInspector` showing each slot defined on the selected code component
2. Each slot displays its current children as a sortable list
3. "Add to slot" button opens a filtered picker (respecting `allowedChildKinds` and `allowedComponents`)
4. Create `VariantInspector` showing variant options as a visual picker with preview images
5. Wire variant selection to dispatch `SET_VARIANT`
6. Wire style regions to the `StyleInspector` — when a code component is selected, style regions appear as sub-sections

**Exit criteria:** Selecting a code component with slots shows the slot inspector. Adding a child to a slot inserts it. Variant selection updates the preview. Style regions appear and are editable per their contracts.

### Phase H — Asset and Template Flows (2 weeks)

**Goal:** Designers can save subtrees as reusable assets, insert asset references, and create pages from templates.

**Tasks:**
1. Create "Save as Asset" flow: select node(s) → name, category, description → extract subtree into a new `AssetComposition` via API
2. Create `ExposedBindingEditor` for marking which content fields are overridable
3. Create `AssetPanel` in the Add panel showing available assets with preview images
4. Dragging an asset inserts an `AssetReferenceNode`
5. When an `AssetReferenceNode` is selected, the content inspector shows only the exposed bindings for override
6. Create "New Page from Template" flow in the page list view: pick template → create page with cloned AST
7. Create asset editing view at `/admin/builder/asset/:assetId`

**Exit criteria:** A designer can select a group of nodes, save as asset, then place that asset on another page. Overriding exposed bindings works. Creating a page from a template pre-fills the composition.

### Phase I — Undo/Redo, Auto-Save, Keyboard Shortcuts (1 week)

**Goal:** The builder feels production-ready with undo/redo, auto-save, and standard keyboard shortcuts.

**Tasks:**
1. Implement undo/redo stack in the reducer (push before mutate, cap at 50)
2. Wire `Cmd+Z` / `Cmd+Shift+Z` keyboard shortcuts
3. Add undo/redo buttons to the `CanvasBar`
4. Implement debounced auto-save (3 seconds after last mutation, via Payload REST API)
5. Show dirty indicator in toolbar
6. Wire `Cmd+S` for manual save
7. Register additional shortcuts:
   - `Delete` / `Backspace` — delete selected node
   - `Cmd+D` — duplicate selected node
   - `Escape` — deselect
   - `Arrow keys` — navigate tree selection
   - `A` — open Add panel
   - `Z` — open Navigator (tree)

**Exit criteria:** Undo/redo works across all mutation types. Auto-save fires 3 seconds after last change. All keyboard shortcuts work. Dirty state indicator shows when unsaved changes exist.

---

## 7. Folder Structure

```
packages/builder-ui/src/
  state/
    builder-state.ts           → BuilderState type, ASTAction union
    builder-reducer.ts         → pure reducer for all AST mutations
    builder-context.tsx        → React context + provider
    use-ast-mutations.ts       → convenience hooks wrapping dispatch
    use-undo-redo.ts           → undo/redo logic
    use-auto-save.ts           → debounced save to Payload API
  features/
    canvas/
      canvas-panel.tsx         → iframe container + overlay layer
      preview-iframe.tsx       → iframe element + postMessage setup
      canvas-overlays.tsx      → selection/hover outlines via floating-ui
      canvas-bar.tsx           → breadcrumbs, breakpoints, undo/redo
      use-canvas-events.ts     → handles postMessage from iframe
    tree/
      node-tree.tsx            → recursive tree view
      node-tree-item.tsx       → single node row (sortable)
      use-tree-dnd.ts          → dnd-kit sortable setup for tree
    inspector/
      style-inspector.tsx      → accordion of style groups
      content-inspector.tsx    → field renderers for content/props
      slot-inspector.tsx       → slot children management
      variant-inspector.tsx    → variant picker
    add-panel/
      add-panel.tsx            → tabbed: primitives, components, assets
      primitive-list.tsx       → draggable primitive items
      component-list.tsx       → draggable code component items
      asset-list.tsx           → draggable asset items
    toolbar/
      toolbar.tsx              → save, publish, status, role indicator
    command-palette/
      command-palette.tsx      → cmdk integration
    token-editor/
      token-editor.tsx         → semantic token editing view
  controls/
    token-picker.tsx           → popover for selecting token values
    color-control.tsx          → color swatch + token picker
    spacing-control.tsx        → visual box model editor
    responsive-toggle.tsx      → breakpoint selector per control
    display-control.tsx        → display mode selector
    direction-control.tsx      → flex direction visual toggle
    align-control.tsx          → alignment visual picker
    justify-control.tsx        → justification visual picker
    number-input.tsx           → numeric input with constraints
    text-input.tsx             → string field input
    enum-select.tsx            → Radix Select for enums
    boolean-toggle.tsx         → Radix Toggle
    image-picker.tsx           → Payload media integration
    link-input.tsx             → URL + page picker
    richtext-input.tsx         → minimal rich text
    array-field.tsx            → repeatable field group
  shared/
    hooks/
      use-selected-node.ts     → derive selected node from AST + selectedNodeId
      use-node-definition.ts   → look up primitive/component definition for selected node
      use-role-access.ts       → derive UI visibility from current user role
    styles/
      builder-theme.css.ts     → vanilla-extract theme tokens
      panel.css.ts             → panel layout styles
      controls.css.ts          → shared control styles
    dnd/
      drag-context.tsx         → DragDropProvider wrapper with shared config
      drop-validators.ts       → allowedChildren / slot validation logic
```

---

## 8. Library Version Summary

| Library | Version | Package | Status |
|---|---|---|---|
| dnd-kit | 0.3.x | `@dnd-kit/react` + `@dnd-kit/helpers` | Pre-1.0, actively maintained, new API |
| Radix Primitives | 1.4.x | `radix-ui` (unified) | Stable |
| Resizable Panels | 4.9.x | `react-resizable-panels` | Stable |
| Floating UI | 0.27.x | `@floating-ui/react` | Stable (long-running 0.x) |
| cmdk | 1.x | `cmdk` | Stable |
| Payload CMS | 3.x | `payload`, `@payloadcms/ui`, `@payloadcms/next` | Stable |

---

## 9. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| `@dnd-kit/react` breaks API before 1.0 | Medium | Medium | Pin version. Our DnD usage is isolated in `tree/`, `add-panel/`, and `shared/dnd/`. Migration surface is small. |
| Cross-iframe drag-and-drop performance | Medium | High | Use transparent overlay in parent frame for pointer events during drag. Avoid sending postMessage on every mousemove — batch with requestAnimationFrame. |
| Canvas overlay positioning drift | Low | Medium | Re-sync bounding rects from iframe on scroll, resize, and AST change. Use `autoUpdate` from floating-ui. |
| Payload `@payloadcms/ui` internal API changes | Low | Low | We use only `useAuth`, `useConfig`, `usePreferences`, and `Button`. All are public exports from the flat entry point. |
| 300+ node AST causes tree/inspector lag | Medium | Medium | Virtualize the tree with `@tanstack/react-virtual`. Memoize inspector controls. Debounce postMessage AST updates. |
| Vanilla-extract build integration with Payload admin | Medium | Medium | Payload uses Next.js App Router which supports vanilla-extract via `@vanilla-extract/next-plugin`. Test this integration early in Phase A. |

---

## 10. Not In Scope

These items are explicitly excluded from this plan and will be addressed separately if needed:

- Animations and interactions builder (Webflow's interactions panel)
- CMS content binding (Webflow's CMS panel for dynamic content)
- Multi-page navigation builder
- Collaboration / real-time multiplayer editing
- Custom code injection panel
- SEO audit panel
- Site-wide style settings (global fonts, colors — handled by the token system, not the builder UI)
- Figma import/export
