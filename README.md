# TaskMaster - Sage & Slate Dashboard

![TaskMaster Dashboard Preview](dashboard.png)

A clean, responsive, and minimalist task management web application built from scratch using semantic HTML5, Vanilla CSS3, and Vanilla JavaScript. 

This project implements the custom **Sage & Slate** design language to create a focused, low-contrast, and aesthetic "calm-tech" environment for productivity.

## Design System & Reference Data

The design system moves away from typical corporate blues toward a grounded, organic professional aesthetic using Material Design 3 tokens.

*   **Primary Brand Color**: Sage Green (`#316342`) for primary actions, checkmarks, and brand identity.
*   **Neutral Surfaces**: Soft off-white (`#F8F9F8`) in light mode and deep slate-green (`#121414`) in dark mode to reduce eye glare.
*   **Typography**:
    *   **Body & Labels**: Inter (Clean, utilitarian sans-serif).
    *   **Headers & Logo**: Space Grotesk (Modern geometric display).
*   **Borders & Depth**: Low-contrast outline borders (`1px` solid Slate-Gray) combined with tonal layers instead of heavy shadows.
*   **Shape Radii**: Soft `4px` corner radius for buttons, inputs, and task items; `8px` for dashboard panels; `12px` for dialog overlays.

## Features

1.  **Task Operations**: Create tasks with titles, category tags, custom due dates, and priority stars. Edit tasks inline or delete them.
2.  **State Management**: Real-time localStorage persistence retains tasks and custom collections across browser reloads.
3.  **Active Filters**: Filter tasks instantly by selecting collections or clicking "Important" in the sidebar navigation.
4.  **Live Search**: Real-time fuzzy filtering of tasks as you type in the search bar.
5.  **Clean Theme Swapping**: Fully integrated light and dark modes with a smooth visual transition.
6.  **Drag & Drop**: Native HTML5 Drag and Drop APIs allow vertical task reordering.
7.  **Custom Dropdown Components**: Fully styled custom collection selectors displaying color indicators for premium styling.

## Getting Started

Simply open `index.html` in any modern web browser, or serve the directory using a local HTTP server:

```bash
# Example serving with Python
python -m http.server 8000
```
