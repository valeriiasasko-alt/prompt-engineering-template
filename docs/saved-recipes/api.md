# Saved Recipes API

Base path: `/api/saved-recipes`

All recipe data is stored in `backend/data/saved_recipes.json` as a JSON array. Writes use a temporary file followed by atomic replacement. There is no authentication or user partitioning in this version.

## `GET /api/saved-recipes`

Returns all saved recipes (`200 OK`, JSON array).

## `GET /api/saved-recipes/{id}`

Returns a full recipe (`200 OK`) or `404 Not Found` when the ID does not exist.

## `POST /api/saved-recipes`

Creates a saved recipe and returns it with a UUID v4 `id` and UTC `saved_at` timestamp (`201 Created`). Request fields: `title`, `diet_type`, `cooking_time`, `ingredients`, and `instructions`.

A title already in the cookbook is rejected case-insensitively after whitespace normalization (`409 Conflict`). Invalid input returns `422 Unprocessable Entity`.

## `DELETE /api/saved-recipes/{id}`

Deletes a saved recipe (`204 No Content`) or returns `404 Not Found` if it does not exist. RTK Query invalidates the list and the deleted entity tag after success.
