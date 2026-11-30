# 005. Household Portions and Estimated Units for Scale-Free Logging

**Status:** accepted

Users tracking nutrition daily without a kitchen scale abandon apps that force gram-only inputs. We make **Household Units** (`cup`, `piece`, `bowl`, `plate`, `tbsp`, `serving`) the primary logging interface while keeping `grams` selectable and storing both the chosen `Portion` (`quantity`, `unitLabel`, `gramsPerUnit`, `isEstimated`) and `grams` on every logged item. Foods use **Verified Servings** from our curated staples or USDA/Open Food Facts metadata first, falling back to clearly badged **Estimated Units** (`1 cup ≈ 200g`, `1 bowl ≈ 300g`, `1 tbsp ≈ 15g`, `1 piece ≈ 50g`, `1 serving ≈ 100g`) when only `per 100g` data exists. Custom Foods are entered per `1 <unit>` and normalized to `per100g` internally so scaling math stays DRY and legacy gram-only logs remain 100% backward-compatible on read.
