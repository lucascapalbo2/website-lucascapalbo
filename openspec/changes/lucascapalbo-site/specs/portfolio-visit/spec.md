# Spec Delta

## Purpose

Lets anyone open lucascapalbo.com and understand who Lucas is and where the work lives, without an account.

## ADDED Requirements

### Requirement: Visit without an account
The site SHALL be fully readable without signing in, creating an account, or passing a private route.

#### Scenario: First arrival
- **WHEN** a visitor opens the public root of the site
- **THEN** the front door is shown with no login step

#### Scenario: Deep link
- **WHEN** a visitor opens the address of a specific piece of work
- **THEN** that piece is shown without asking for credentials

### Requirement: Front door is a person
The front door MUST show Lucas's name and a line that could only be his, before any job list, technology list, or metric.

#### Scenario: First screen
- **WHEN** the front door has finished loading
- **THEN** the name and that line are visible without scrolling

### Requirement: Wayfinding stays available
A persistent bar MUST tell the visitor where they are, offer the front door and the pieces of work, and remain usable while content moves.

#### Scenario: Reaching a chapter
- **WHEN** the visitor scrolls to a chapter or jumps to it from the bar
- **THEN** the bar still offers a way back to the name at the top

#### Scenario: The bar does not become a product menu
- **WHEN** the visitor looks at the bar
- **THEN** it does not present login, settings for an app, or a dashboard sidebar

### Requirement: Contact is public
The visit MUST expose a way to reach Lucas (email and a public profile link) without a form account.

#### Scenario: Finding contact
- **WHEN** the visitor looks for how to reach him
- **THEN** the contact is visible on the front door or one action away from the bar
