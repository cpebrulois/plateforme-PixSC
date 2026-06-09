#!/usr/bin/env bash
# ============================================================
#  Renommage propre des fichiers PSC1_* -> PSC_*
#  À lancer UNE SEULE FOIS depuis le dossier du projet.
#  - Windows : ouvrir "Git Bash" dans le dossier, puis :  bash renommer_fichiers_PSC.sh
#  - Mac/Linux : ./renommer_fichiers_PSC.sh
#
#  Le contenu des pages est déjà en "PSC" : ce script ne change que
#  les NOMS de fichiers (impossible à faire sans terminal) et les
#  liens correspondants dans le hub. L'historique Git est préservé.
# ============================================================
set -e
cd "$(dirname "$0")"

echo "==> Renommage des modules PSC1_*.html -> PSC_*.html"
shopt -s nullglob
for f in PSC1_Module_*.html; do
  new="PSC_${f#PSC1_}"            # PSC1_Module_X.html -> PSC_Module_X.html
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1 && git ls-files --error-unmatch "$f" >/dev/null 2>&1; then
    git mv -f "$f" "$new"
  else
    mv -f "$f" "$new"
  fi
  echo "    $f  ->  $new"
done

echo "==> Mise à jour des liens du hub (index.html)"
if [ -f index.html ]; then
  sed -i.bak 's/PSC1_Module_/PSC_Module_/g' index.html && rm -f index.html.bak
  echo "    liens PSC1_Module_ -> PSC_Module_  OK"
fi

# ------------------------------------------------------------
# OPTIONNEL : décommente ces lignes si tu veux aussi nettoyer
#  - le doublon accidentel "(1)"
#  - l'ancienne page de redirection index_PSC1.html
# ------------------------------------------------------------
# rm -f "PSC_Module_RCP_ADULT_01 (1).html"
# rm -f index_PSC1.html
# rm -f index_PSC.html

echo "==> Terminé. Pense à :  git add -A && git commit -m \"Renommage PSC1 -> PSC\" && git push"
