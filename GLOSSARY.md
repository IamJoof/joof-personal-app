# Joof Personal App

Personal nutrition and health tracking for daily, scale-free meal logging and metabolic awareness.

## Language

**Portion**:
The amount of a food logged in a meal, expressed as a quantity paired with a unit (for example, `1.5 cups`, `2 pieces`, or `150 g`) and its gram equivalent.
_Avoid_: Amount, size, dose

**Household Unit**:
A scale-free everyday measure such as `cup`, `piece`, `bowl`, `plate`, `tbsp`, or `serving`, mapped to a gram equivalent.
_Avoid_: Measurement, container

**Verified Serving**:
A food-specific household unit whose gram equivalent comes from a nutrition database, product label, or curated staple entry.
_Avoid_: Exact serving, official weight

**Estimated Unit**:
A generic fallback household unit used when a food lacks a verified serving, explicitly marked as estimated to avoid false precision.
_Avoid_: Guess, default weight

**Custom Food**:
A user-defined food or mixed dish saved locally with its own household serving unit and nutrition values (for example, `1 bowl Sinigang`).
_Avoid_: User food, recipe entry

**Bonus Deficit**:
Active exercise calories tracked separately from daily eating allowance and never added back to remaining food calories.
_Avoid_: Exercise credit, earned calories
