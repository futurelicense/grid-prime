# Interactive simulation

Open `/simulation`, or select **Watch a simulation** on the landing page. No sign-in or API credentials are required.

Choose typical demand, heatwave, or resource outage; adjust the budget; then start playback. One simulated hour passes per second by default, with 2× and 4× speeds available. Pause/resume and restart are supported. Scenario and budget controls lock once playback starts; restart unlocks them.

The demonstration uses 72 deterministic synthetic historical observations and the existing seasonal-naive forecast, holdout validation, seeded scenario calculation, and portfolio optimizer. The heatwave increases demand by 25% from hour eight; the outage reduces baseline capacity by 25% from hour eight. Portfolios are checked against the scenario-adjusted forecast peak, 15% reserve, and selected budget.

At simulated 12:00, playback waits for a written review reason. Accepting a feasible plan includes its additional capacity from that point onward. Returning a plan continues without adding resources. An infeasible plan can only be returned. At 24:00, the demonstration ends; restart to compare assumptions.

The demo runs entirely in browser memory. It does not write case records, reviews, outcomes, or session cookies. Refreshing resets it. Scenario settings are known in advance, and this illustration assumes immediate resource availability after acceptance. It does not model project lead times, power flow, dispatch, or validated outage prevention. The headroom metric is `(available capacity / demand - 1) × 100`; it is not a certified reliability indicator.

Calculation checks are included in `web/src/lib/simulation.test.ts` and run with `npm test`.
