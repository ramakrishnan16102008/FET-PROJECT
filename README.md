# SnapZone
A front-end photo gallery built with semantic HTML, CSS Grid and vanilla JavaScript.

## Run
Extract the project and open index.html in a modern browser. For a consistent address while testing saved photos, open the project in VS Code and use Live Server. No npm install or build is needed.

## Contest walkthrough
1. Select several photos with Choose photos, or drag them onto the upload area.
2. On a supported phone, Take a photo requests the rear camera. The browser may offer its file picker. Choose JPEG if the camera normally saves HEIC.
3. Each card shows the original file size, actual image format and decoded pixel dimensions. Select the thumbnail to see the full image. Escape or Close returns to the gallery.
4. Drop a text file and a photo larger than 10 MiB to demonstrate rejection. Valid photos in the same batch still appear.
5. Refresh the same browser at the same address to see saved photos. They are kept in IndexedDB on that device. Clearing site data clears the gallery.

## How it works
HTML supplies the two file inputs. JavaScript checks the byte count and the file's header before reading accepted files with FileReader.readAsDataURL(). The browser must also successfully decode each image before a card appears. CSS Grid adapts the column count to the screen. Thumbnail cropping is visual only. The original image bytes are preserved. Photos stay on the device and are never sent to GitHub.

## Publish the source
The ZIP includes the project working files and a portable Git bundle containing its commit history. Open a terminal in the extracted folder containing SnapZone.bundle:

    git clone SnapZone.bundle SnapZone-repo
    cd SnapZone-repo
    git log --oneline

Create an empty GitHub repository named SnapZone under your team's chosen account. Leave the README, license and gitignore options unchecked. Replace YOUR-ACCOUNT with the repository owner, then run:

    git remote set-url origin https://github.com/YOUR-ACCOUNT/SnapZone.git
    git push -u origin main

Sign in to GitHub if prompted. Make future team changes in SnapZone-repo. Each teammate should commit using their own configured Git identity. Git records changes to the website source. IndexedDB retains the user's photo collection.
