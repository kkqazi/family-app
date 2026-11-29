# Family app — itinerary import file

Plans → **Import an itinerary file** (admins) accepts one `.json` file in this shape.
Dates inside the file are `YYYY-MM-DD` (the app shows them as dd-mm-yyyy). Times are `HH:MM`.

```json
{
  "id": "toronto-2027-03",                  // unique; stops the same file being imported twice
  "name": "Toronto family visit",
  "event": { "title": "Toronto family visit", "type": "holiday | visit",
             "start": "2027-03-20", "end": "2027-03-23", "place": "Toronto",
             "note": "flight numbers, booking refs", "who": ["Khurram", "Sana", "Eli"],
             "match": "toronto" },             // optional word to find an existing plan
  "places": [ { "day": "2027-03-20", "time": "10:00", "title": "CN Tower",
                "cat": "sight|food|outdoor|kids|shop|mosque|stay|travel|other",
                "note": "tips, prices, warnings", "addr": "CN Tower, Toronto", "link": "" } ],
                                              // day "" = swap-in / backup (not on a day)
  "notes": [ { "title": "✈️ Flights", "note": "multi-line text",
               "color": "#FFF3B0|#D8F1E4|#DCEBFF|#FDE2E4|#EDE3FF|#FFE6C9" } ],
  "todos": [ { "title": "Book flights", "due": "2027-01-10", "assignee": "Khurram",
               "note": "", "link": "https://…", "list": "travel" } ]
}
```
`who` and `assignee` use first names as they appear in the app. Limits: 200 places, 60 notes, 100 to-dos.
