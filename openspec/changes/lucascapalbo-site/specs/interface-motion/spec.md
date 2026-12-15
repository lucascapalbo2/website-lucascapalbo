# Spec Delta

## Purpose

Makes the visit one descending reading: the résumé stays in front, motion belongs to the scroll, and no reference site is reproduced.

## ADDED Requirements

### Requirement: The visit descends
The portfolio MUST be one continuous scroll, not a sequence of page swaps. Chapters MUST arrive by moving down the same page. The bar MUST stay put while the film moves.

#### Scenario: Moving from the name to a chapter
- **WHEN** the visitor scrolls from the name into a chapter
- **THEN** the chapter comes into the same view and the bar does not unload or fade away

#### Scenario: A control that jumps
- **WHEN** the visitor uses the bar to reach a chapter
- **THEN** the page scrolls to that chapter along the same downward path

#### Scenario: Reduced motion
- **WHEN** the visitor has asked the system to reduce motion
- **THEN** chapters appear with a short fade, or instantly, and nothing travels

### Requirement: Space is his, not a copy
A spatial or moving layer MAY sit with the words. It MUST be an original form. The site MUST NOT reproduce another site's signature: a painted coast behind a résumé, a walkable character world, glass discs under a product wordmark, or numbered film slates.

#### Scenario: Reading the journey
- **WHEN** the visitor reads the career on the first descent
- **THEN** the words stay legible and in front of any moving layer, and the pointer stays on the text

#### Scenario: No borrowed world
- **WHEN** the visitor compares the first screen with the references used while designing
- **THEN** the objects, the palette, and the first sentence are not recognizable as those sites

#### Scenario: No game to play
- **WHEN** the visitor looks for how to go further
- **THEN** further means the next chapter, not controls for walking or driving a scene

### Requirement: Opening comes from the control
A piece that opens over the page MUST grow from the control that opened it, and MUST leave toward that same control. It MUST NOT appear from nothing or from the center of the screen unless it is a dialog with no anchor.

#### Scenario: Pressing a piece
- **WHEN** the visitor presses a piece
- **THEN** the opened surface is visually tied to that control, already at a readable size as it appears

### Requirement: Press is felt immediately
Every pressable control MUST respond on pointer down with a slight scale, and MUST return when released. The response MUST NOT wait for the scroll to finish.

#### Scenario: Pressing the bar
- **WHEN** the visitor presses a bar control
- **THEN** the control scales down before the page starts to move

#### Scenario: Reduced motion on press
- **WHEN** the visitor has asked the system to reduce motion and presses a control
- **THEN** the control does not move, and any color change may still occur

### Requirement: Frequent chrome does not perform
Controls the visitor may hit many times in one reading (the bar, language or theme if present) MUST NOT play an entrance animation. Scroll-in motion MUST be limited to content the visitor has not yet seen.

#### Scenario: Returning to the front door
- **WHEN** the visitor returns to the front door in the same session
- **THEN** the headline does not replay a staged entrance

#### Scenario: First sight of a later section
- **WHEN** a section below the first screen enters view for the first time
- **THEN** it may ease into place once, and it does not block interaction while it moves
