// Operation 2: record a completed planned workout
// Validate assignment/member/plan in the application first.
// The selected plan name is captured as a historical snapshot.
db.workouts.insertOne({
  memberId: ObjectId("675000000000000000000001"),
  assignmentId: ObjectId("675000000000000000000004"),
  planNameSnapshot: "Upper Body Strength",
  startedAt: new Date("2026-12-22T12:00:00Z"),
  durationMin: NumberInt(35), totalSets: NumberInt(3),
  exercises: [{ name: "Bench press", sets: NumberInt(3),
    reps: NumberInt(8), weightKg: 62.5 }]
}, { writeConcern: { w: "majority" } });
