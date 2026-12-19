
import "./RecentActivity.css";

const activities = [
  {
    id: 1,
    type: "expense",
    title: 'You added "Groceries"',
    detail: "Your share was ₹52.61",
    date: "Today",
    icon: "₹",
  },
  {
    id: 2,
    type: "expense",
    title: 'You added "Room Supplies"',
    detail: "Your share was ₹152.61",
    date: "Today",
    icon: "₹",
  },
  {
    id: 3,
    type: "group",
    title: 'You created a group "Hostel Room"',
    detail: "4 members",
    date: "Yesterday",
    icon: "G",
  },
  {
    id: 4,
    type: "payment",
    title: "Settlement recorded",
    detail: "You paid Dinesh ₹50.00",
    date: "Yesterday",
    icon: "✓",
  },
];

export default function RecentActivity() {
  return (
    <section className="recent-activity">
      <div className="activity-header">
        <h2>Recent Activity</h2>
        <button className="view-all-button">View all</button>
      </div>

      <div className="activity-list">
        {activities.map((activity) => (
          <div className="activity-item" key={activity.id}>
            <div className={`activity-icon ${activity.type}`}>
              {activity.icon}
            </div>

            <div className="activity-details">
              <p className="activity-title">{activity.title}</p>
              <p className="activity-description">{activity.detail}</p>
              <span className="activity-date">{activity.date}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
