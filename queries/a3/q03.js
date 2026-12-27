// Operation 3: daily activity for December 2026
db.daily_activity.find({
  memberId: ObjectId("675000000000000000000001"),
  date: { $gte: new Date("2026-12-01T00:00:00Z"),
          $lt: new Date("2027-01-01T00:00:00Z") }
}, { _id: 0, date: 1, steps: 1, activeMinutes: 1 })
  .sort({ date: 1 });
