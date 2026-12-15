# 007 — Auth modal: keep the form while loading and animate the close

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: MEDIUM
- **Category**: Physicality / continuity
- **Estimated scope**: 2 files (`AuthenticationModal/index.tsx`, `pages/Auth/index.tsx`), ~30 lines

## Problem

1. While signing in, the whole form is replaced by `<SpinnerOverlay />`, which
   is at least `min-h-[40vh]` tall, so the dialog suddenly changes height and
   content.

```tsx
// src/diplomat/presentation/components/AuthenticationModal/index.tsx:63-66 — current
<DialogContent className="max-w-md">
  {loading ? (
    <SpinnerOverlay />
  ) : (
    <>
```

2. The dialog is rendered with `open` always true and `onCancel` navigates away
   immediately (`pages/Auth/index.tsx:65`), so the route unmounts the dialog
   before Base UI can run its `data-ending-style` exit. Expected: the dialog
   disappears with a hard cut. Confirm in the running app first (slow
   animations to 10% and press the X); if it already animates, skip step 3 and
   report.

## Target

- Keep the form mounted while loading. Disable the inputs and buttons, and show
  a small spinner inside the primary submit button instead of replacing it.
- Close in two phases: local `open` state goes false (Base UI plays the exit),
  then `onCancel()` runs when the exit finishes via Base UI's
  `onOpenChangeComplete`.

```tsx
const [open, setOpen] = useState(true);

<Dialog
  open={open}
  onOpenChange={setOpen}
  onOpenChangeComplete={(isOpen) => {
    if (!isOpen) onCancel();
  }}
>
```
Route both the X button and Escape/backdrop through `setOpen(false)`
(`onClick={() => setOpen(false)}` on the X at line 70).

Submit button content while loading:

```tsx
<Button type="submit" fullWidth size="lg" disabled={loading}>
  {loading ? <Spinner size="sm" className="text-surface" /> : isSignUp ? t("auth.signUp") : t("auth.signIn")}
</Button>
```
Add `disabled={loading}` to both `Input`s, the Google button and the toggle
button. Import `Spinner` instead of `SpinnerOverlay`.

## Repo conventions to follow

- `Spinner` and its size variants: `src/shared/components/ui/spinner.tsx`.
- Dialog exit styles: `src/shared/components/ui/dialog.tsx:36`.

## Steps

1. Verify in `node_modules/@base-ui/react/dialog` types that `Dialog.Root`
   accepts `onOpenChangeComplete`. If not, STOP and report.
2. Remove the `loading ?` / `SpinnerOverlay` branch and render the form always;
   apply the disabled states and button spinner.
3. Add the local `open` state and two-phase close.

## Boundaries

- Do NOT change `Dialog` primitives or any copy/i18n keys.
- Do NOT change the auth logic or error handling.
- Keep the success path as is: `router.navigate("/home")` still runs after login.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: submit the form with a slow network (DevTools throttling):
  the dialog height does not change, the button shows a spinner, fields are
  disabled. Press X, Escape and click the backdrop: the dialog scales/fades out
  over 200ms and only then does the home page transition start.
- **Done when**: no height jump on submit and a visible exit on every close path.
