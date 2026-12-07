# TypeFoundry — Font Design Studio

TypeFoundry is a professional, browser-based font design studio for creating, editing, previewing, and exporting custom typefaces. It provides a complete workspace for typography designers, developers, and creative professionals to build fonts using vector-based glyph editing and detailed typographic controls.

## Features

### Font Project Management
- Create and manage multiple font projects.
- Configure font family names, styles, weights, and metadata.
- Save and reopen projects locally.
- Import and export project files.
- Manage glyph sets and character collections.

### Glyph Editor
- Design individual characters using vector paths.
- Create and edit Bézier curves.
- Add, move, and remove anchor points.
- Adjust handles and path direction.
- Control glyph width, height, and side bearings.
- Use grid, guides, and alignment tools.
- Undo and redo editing operations.

### Character Map
- Browse available characters and glyphs.
- Search characters by name or Unicode value.
- View glyph completion status.
- Select characters for editing.

### Typography Controls
- Configure font metrics and spacing.
- Adjust kerning pairs.
- Preview text with custom spacing.
- Configure ascender, descender, and baseline values.
- Manage font weight and style metadata.

### Live Preview
- Preview custom text using the current font.
- Adjust font size, line height, and letter spacing.
- Test different text samples.
- Compare typography variations.

### Export
- Export supported font formats such as TTF, OTF, and WOFF/WOFF2 where implemented.
- Export SVG glyphs.
- Save project data locally.
- Validate font metadata before export.

## Technology Stack

- Python
- Django
- Flask for optional specialized services
- HTML5
- CSS3
- JavaScript
- SVG and Canvas
- FontTools
- Local JSON file storage
- Browser LocalStorage and IndexedDB

## Architecture

TypeFoundry uses a local-first architecture. Django handles the main application, while JavaScript powers the interactive glyph editor and typography workspace.

Project data is stored locally using JSON files and browser storage. No database server is required.

## Privacy and Storage

- No external AI services.
- No API keys required.
- No cloud account required.
- No database required.
- Local project storage.
- User-controlled import and export.

## Getting Started

Clone the repository:

```bash
git clone https://github.com/yourusername/typefoundry.git
cd typefoundry
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it:

Windows:

```bash
venv\Scripts\activate
```

Linux/macOS:

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the application:

```bash
python manage.py runserver
```

Open:

```text
http://127.0.0.1:8000/
```

## Project Goals

TypeFoundry aims to make professional font creation accessible through an integrated design environment with precise vector editing, typography controls, and local font generation.

## License

This project is intended for educational and development purposes. Add your chosen license before distributing the repository.
