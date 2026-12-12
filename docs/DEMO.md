# DealFlow demo script (about 3 minutes)

**Before you start:** run `start.ps1`, open http://localhost:5173. Keep a second browser window ready.

1. **Problem (20 sec)**
   "A small business owner in Pune needs a web developer. Another one a few streets away offers exactly that.
   They never meet. DealFlow fixes this by matching what you need with what others offer."

2. **Login (10 sec)**
   Log in as `demo@dealflow.com` / `demo12345` (Pixel Studio, a marketing agency).
   Mention: password is hashed, login uses a JWT token.

3. **Dashboard with matches (60 sec) - the main moment**
   - Point at the **100/100** match: Pixel Studio *needs a web developer*, CodeCraft Labs *offers web development*.
   - Point at the **"why it matched"** box: Same category (+40), Shared tags react, web, java (+40), Same city Pune (+20).
   - Point at the lower **42** match (LearnLoop): partial score, because only a related category and some tags match.
   - Say: "No black box. Every point has a reason, so the user can trust it."

4. **Post a new listing, by voice (40 sec)**
   Tap the mic button (bottom right) and say: "I need a delivery partner in Pune for cold chain". The form fills itself. Press Post.
   (Or type it manually as below.)
   Go to "My Needs & Offers". Post a NEED: *"Need delivery partner"*, Logistics, Pune, tags `delivery, last mile`.
   Go back to Matches: SwiftMove Logistics appears. Also show Pause and Delete.

5. **Privacy (20 sec)**
   Point at the footer. "Matched businesses see only business name, city, category, website and the contact email
   the owner chose to share. Never login details. Passwords are hashed."

6. **Business model (30 sec)**
   "Free for basic use. Pro at Rs 499/month unlocks all matches and contact details. A white-label plan for
   chambers of commerce and incubators. One good partner is worth far more than the fee."

## If something goes wrong
- Blank page / "Backend not reachable": wait 20 seconds, the backend is still starting. Check the backend window.
- MySQL not running: run `start.ps1` again, or start backend with `-Dspring-boot.run.profiles=h2`.
- Want a fresh demo: in MySQL run `DROP DATABASE dealflow;` and restart the backend (seed data is recreated).
