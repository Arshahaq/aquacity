# AquaCity: The Last Drop

AquaCity is a browser-based city and water-management strategy game. You build roads, homes, farms and public facilities while operating a complete water network through rain, drought, pollution, infrastructure failures and population growth.

The game is a static web application. Its code is organized into separate folders by responsibility, while `aquacity.html` remains the single page entry point. It needs no build step, backend or external game assets.

## Project layout

```text
aquacity.html          Page structure and application entry point
scripts/
  simulation.js        City state, rules, economy, water systems and campaign
  renderer.js          Canvas artwork, camera, map drawing and picking
  game.js              Interface, player input, saves and main game loop
styles/
  aquacity.css         Layout, HUD, menus and responsive styling
netlify.toml           Static hosting configuration and root redirect
README.md              Game guide and project documentation
```

The JavaScript files are loaded in order from the HTML page: simulation first, renderer second, and game interface last. Keep this order when adding or rearranging scripts, because later parts use the earlier parts.

## Play

- Open `aquacity.html` in a modern browser.
- Or deploy the repository on Netlify; `netlify.toml` redirects `/` to `aquacity.html`.
- Use the 3D button or press `R` to switch into cinematic 3D/isometric mode.
- Press `V` to inspect pipe and sewer networks.

## Core objective

Keep the city supplied with clean water, treat wastewater, protect the river and aquifer, and maintain enough sustainability to complete the campaign.

A sustainable day requires:

- At least 95% of demand is met.
- Pollution is below 50%.
- Groundwater remains above 20%.

The final win condition is reached on day 30 or later with at least 24 sustainable days among the final 30 and pollution below 45%. The city can lose when clean water runs out with sustained shortages, or when pollution remains at 85% for a full day.

## How to play

### Move and inspect

- Drag the map or use `W`, `A`, `S`, `D` / arrow keys to move.
- Use the mouse wheel, pinch gesture, `+` or `-` to zoom.
- Press `Home` or use the target button to recentre.
- Click a building or infrastructure tile to inspect it.
- Drag from a highlighted map area to place roads and buildings.
- Right-click or press `Esc` to cancel a selected tool.

### Simulation controls

- `Space` pauses or resumes.
- `1`, `2` and `3` select normal, double and four-times speed.
- `R` switches between classic isometric and cinematic 3D view.
- `V` toggles pipe-view mode.

## The water system

The city has three major infrastructure systems:

1. **Clean water:** River intakes and wells draw raw water. Treatment plants clean it and place it on blue water-main lines.
2. **Wastewater:** Buildings discharge wastewater into purple sewer lines. Sewage treatment plants and recycling facilities reduce pollution and recover water.
3. **Storm drainage:** Gray storm drains reduce flooding during heavy rain.

Buildings connect to clean water and sewage networks through adjacent tiles. Farms do not require roads, but homes, offices, factories, schools and hospitals require road access.

Amber lines represent raw-water flow. Blue lines represent clean water. Purple lines represent sewage. Drain lines show storm-water routing.

### Water resources

- **River Intake:** Pumps raw water from the river. Production falls as river level falls.
- **Groundwater Well:** Pumps water from a finite aquifer.
- **Water Treatment Plant:** Converts raw water into clean drinking water.
- **Storage Reservoir:** Stores clean water for shortages or dry periods.
- **Rainwater Harvester:** Captures rainwater for the clean-water network.
- **Recharge Pit:** Sends rain underground and slowly restores groundwater.
- **Sewage Treatment Plant:** Cleans wastewater and can send reclaimed water to farms.
- **Water Recycling Facility:** Produces reusable water from treated sewage.
- **Pollution Control Centre:** Detects sewer leaks and reduces pollution.

## Buildings and infrastructure

### Residential and commercial buildings

- **Family House:** Moderate population and water demand.
- **Apartment Block:** High population, income and water demand.
- **Village House:** Lower population and modest water demand.
- **Commercial Office:** Generates income from the commercial network.
- **Industrial Works:** Adds jobs and income but increases water and pollution pressure.
- **Farm:** Uses water for crops and earns income based on supply.
- **School:** Raises happiness and is a key civic building.
- **Hospital:** Receives water first during shortages and reduces health risk.
- **Water Management HQ:** Your central office; upgrades improve forecasting and repair capability.

### Network tiles

- **Road:** Connects buildings to the city.
- **Water Main:** Carries clean and raw water.
- **Sewer Line:** Carries wastewater.
- **Storm Drain:** Protects nearby buildings from flood damage.
- **Street Bundle:** Places road, clean-water main and sewer together.
- **Bulldoze:** Removes buildings or individual network tiles.

## Management systems

### Supply allocation

The Water Management menu lets you set a supply limit and priority rank for:

- Hospitals
- Residential areas
- Village homes
- Government buildings
- Commercial buildings
- Farms

Hospitals receive priority during shortages. Allocations can be changed at any time.

### Pump controls

River intakes and groundwater wells have adjustable pumping rates. Reducing pumping protects the river and aquifer but lowers supply.

### Repairs and upgrades

- Building condition decreases with use and incidents.
- Repairs restore condition and efficiency.
- Buildings can be upgraded through three levels.
- Water mains, sewers and storm drains can be network-upgraded.
- Broken mains and sewers reduce performance and increase pollution or leaks.

### Weather and incidents

The city experiences:

- Light, moderate or heavy rain
- Failed rain forecasts
- Drought
- River spill incidents
- Treatment plant breakdowns
- Sewer and water-main leaks
- Heavy-rain flooding
- Groundwater depletion
- Population surges
- Hospital emergencies
- Pollution incidents
- Conservation campaigns

Rainwater harvesters collect rain; recharge pits send water underground. Buildings without nearby storm drainage are vulnerable during heavy rain.

## Campaign levels

The campaign becomes harder through seven levels. Each level expands the playable district and increases demand.

| Level | Name | District | Objective |
|---:|---|---|---|
| 1 | Beginner Settlement | 52x52 | Reach 100 residents, meet at least 80% of demand for 3 days, and survive 3 days. |
| 2 | Growing Town | 56x56 | Reach 125 residents, connect a Rainwater Harvester, and meet 75% of demand for 3 days. |
| 3 | Expanding City | 60x60 | Reach 155 residents, connect a Sewage Treatment Plant, keep pollution below 65%, and meet 75% of demand for 3 days. |
| 4 | Industrial City | 64x64 | Reach 185 residents, operate a Water Recycling Facility, and meet 72% of demand for 3 days. |
| 5 | Water Crisis | 68x68 | Reach 220 residents, keep hospitals at 75% satisfaction, and meet 75% of demand for 3 days. |
| 6 | Severe Drought | 68x68 | Reach 255 residents, survive drought with 20% groundwater remaining, and meet 70% of demand for 3 days. |
| 7 | Mega City | 68x68 | Reach 290 residents, operate pollution control, recover from a spill, and meet 72% of demand for 3 days. |

Completing a level gives money, unlocks the next level and records a performance star rating. After Level 7, the city can continue in Free Play.

## Officer objectives

The campaign also includes smaller standing objectives:

- Repair the initial water-main leak
- Build a Sewage Treatment Plant
- Connect a Rainwater Harvester
- Build a Recharge Pit
- Place 8 storm-drain tiles
- Build a Pollution Control Centre
- Run a Water Recycling Facility

Completing objectives awards additional money.

## Saves and settings

- The game supports three local save slots.
- Saves are stored in browser local storage.
- A campaign can be saved, loaded or restarted.
- Settings include simulation speed, city growth policy and reduced motion.
- The game continues in Free Play after the final campaign objective.

## 3D view

AquaCity uses a real-time canvas isometric renderer. The 3D/cinematic mode does not replace the simulation: it changes the camera projection while preserving the existing grid, roads, buildings and controls.

The visual experience includes:

- Building height and isometric depth
- Animated water, sewage and pipe flow
- Rain, cloud shadows and flood effects
- Day/night lighting
- Construction cranes and scaffolding
- Reservoir water levels
- Smoke, flags, street vehicles and pedestrians
- Animated leaks and pollution effects
- Building status badges and upgrade indicators
- A live minimap

## Running locally

No package installation or build step is required. Open `aquacity.html` in a modern browser, or serve this folder with any static web server:

```text
python -m http.server 8000
```

Then open `http://localhost:8000/aquacity.html`.
#   a q u a f r e - e h a c k  
 