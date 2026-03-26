# Expense Monitoring and Detection System

Advanced expense tracking application with real-time anomaly detection using Z-Score and IQR statistical methods.

## Features

- **Real-time Expense Tracking** - Add, view, and manage expenses instantly
- **Anomaly Detection** - Automatically detect unusual spending patterns using:
  - Z-Score Analysis (Statistical deviation)
  - IQR Method (Interquartile Range)
  - Percentage Deviation (For small datasets)
- **Advanced Filtering** - Filter by category, amount range, and anomaly status
- **Dark/Light Mode** - Toggle between professional dark and light themes
- **Admin Dashboard** - View all user metrics and system statistics
- **PDF Reports** - Generate detailed expense reports with charts
- **CSV Import** - Bulk import expenses from CSV files
- **Real-time Charts** - Pie charts and bar charts with glossy colors
- **Session Persistence** - Stay logged in across page refreshes

## Getting Started

### Prerequisites
- Java 8+
- Python 3.x
- SQLite (included)

### Running the Application

**Terminal 1 - Start the API Backend (Port 8081):**
```bash
javac -cp "lib/*" src/ExpenseAPI.java src/ModernExpenseTracker.java src/PDFReportGenerator.java src/ChartPanel.java
java -cp "src;lib/*" ExpenseAPI
```

**Terminal 2 - Start the Web Frontend (Port 8000):**
```bash
python server.py
```

**Then open in your browser:**
```
http://localhost:8000/index.html
```

## Demo Credentials

- **User**: user / user123
- **Admin**: admin / admin123

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Chart.js)
- **Backend**: Java (HttpServer)
- **Database**: SQLite
- **Server**: Python (Simple HTTP Server)

## Project Structure

```
├── index.html              # Main web interface
├── app.js                  # Frontend logic
├── style.css               # Styling (dark/light themes)
├── server.py               # Python web server
├── src/
│   ├── ExpenseAPI.java     # REST API endpoints
│   ├── ModernExpenseTracker.java  # Database & anomaly detection
│   ├── PDFReportGenerator.java    # PDF report generation
│   └── ChartPanel.java     # Chart rendering
├── lib/
│   └── sqlite-jdbc-3.42.0.0.jar  # SQLite driver
└── expenses.db             # SQLite database
```

## Key Features Explained

### Anomaly Detection
The system uses three methods to detect anomalies:

1. **Z-Score Method**: Measures how many standard deviations a value is from the mean
   - CRITICAL: >3σ (99.7% of data within range)
   - HIGH: 2.5-3σ (99.4% of data within range)
   - MODERATE: 2-2.5σ (95% of data within range)

2. **IQR Method**: Uses quartiles to identify outliers
   - Upper Limit = Q3 + (1.5 × IQR)
   - Flags any value exceeding this limit

3. **Percentage Deviation**: For small datasets
   - Flags values >100% different from median

### Filtering
- Filter by category
- Filter by amount range (min/max)
- Show only anomalies
- Reset filters to view all transactions

### Themes
- **Dark Mode**: Professional dark glossy theme (default)
- **Light Mode**: Clean, bright professional theme
- Theme preference is saved to browser storage

## Usage

1. **Login** with demo credentials
2. **Add Expenses** manually or upload CSV
3. **Run Scan** to detect anomalies
4. **View Reports** with charts and statistics
5. **Filter Transactions** by various criteria
6. **Toggle Theme** between dark and light modes
7. **Export Data** as CSV or PDF

## Notes

- Transaction IDs reset to 1 when all data is cleared
- All data is stored locally in SQLite database
- Charts update in real-time as expenses are added/deleted
- Anomalies are flagged with ⚠️ indicator