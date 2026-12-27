// Operation 1: last 10 workouts for a member
db.workouts.find(
  { memberId: ObjectId("675000000000000000000001") },
  { _id: 0, startedAt: 1, planNameSnapshot: 1,
     durationMin: 1, totalSets: 1, exercises: 1 }
).sort({ startedAt: -1 }).limit(10);
