# Website

The product page (`index.html`) and technical docs (`docs.html`), served by
GitHub Pages from this folder. Plain HTML and CSS; it also opens straight from
disk.

The clips and screenshots in `media/` are recorded from the dev harness with the
made-up demo family:

    npm run build
    python3 tools/record/record.py                  # all clips
    python3 tools/record/record.py chores dinner    # just these
    python3 tools/record/record.py --shots          # clips + still screenshots

Needs google-chrome and Python Pillow.
