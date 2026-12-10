> aadam gafar - data scientist
> +44 7788675114  |  aadamhgafar@gmail.com
> linkedin.com/in/agafar |  github.com/Aadam-Gafar | aadamgafar.com

// PROFESSIONAL SUMMARY
Software developer transitioning to data science with 3+ years of experience and advanced ML training from Cambridge. Built production-ready forecasting models (Weight Forecasting for Athletes Using Nutrition Data) using SARIMAX/XGBoost, explicit safety constraints, and rigorous statistical validation - achieving 90%+ accuracy.
Also created the Mono Suite, a collection of distraction-free, local-only tools. This includes Mono for YouTube, a browser extension with 1000+ users, and **Mono for Desktop**. Engineered with Rust, Tauri, and SQLite to handle massive local libraries, it replaces clunky file explorers with a private, streaming-style interface. It automatically turns scattered video folders into a searchable library featuring instant hover previews and timeline scrubbing, without ever altering your files.

// HEADLINE PROJECT, available on GitHub
Weight Forecasting for Athletes Using Nutrition Data
A time-series forecasting pipeline demonstrating that daily nutrition data (calories, macros, expenditure) carries statistically significant predictive power over weight change for athletes managing competition weight cuts. Built using personal MacroFactor tracking data as an amateur boxer.
Achieved 90.91% directional accuracy on held-out test set (p = 0.006, binomial test at 99% confidence), outperforming univariate baseline (0% accuracy) and demonstrating nutrition signals meaningfully improve forecasting beyond weight momentum alone.
Applied Binary Segmentation changepoint detection (ruptures) to identify distinct training phases (cut/bulk/maintenance), selecting Phase 1 (0.80x volatility ratio) for model training based on clean deficit-response signal quality.
Conducted rigorous model comparison (SARIMA, SARIMAX, XGBoost) with 5-fold walk-forward cross-validation, demonstrating SARIMAX outperforms complex ML approaches (XGBoost: 74% avg accuracy, 35.6% std) due to physiologically linear deficit-weight relationship.
Identified and removed multicollinear features (Calories vs Caloric Deficit, r=0.99) and rejected lagged target variables that caused severe overfitting in XGBoost, ensuring models learn from nutrition rather than weight momentum.
Designed production-ready safety constraints: physiological clipping (±0.5% bodyweight/day), phase-specific training windows, data quality checks, and safe mode toggle with explicit user warnings for unrestricted forecasts.
Framework is transferable: users import MacroFactor XLSX, pipeline detects training phases, trains SARIMAX on optimal window, and forecasts weight trajectory with deadline contextualization ("Increase deficit by 100 kcal/day to hit 70 kg safely").

// EDUCATION
MSc Statistics - University of Birmingham, 2026 – 2027
Postgraduate study covering Bayesian and nonparametric inference, statistical machine learning, computational statistics, statistical modelling, and time series prediction, alongside an independent statistics project. 
Career Accelerator in Data Science w/ ML & AI - University of Cambridge ICE, 2025 – 2026
Advanced curriculum covering statistical modelling, supervised and unsupervised ML pipelines, deep learning, and Python-based model development and evaluation.
Coursework emphasis on rigorous methodology, cross-validation, and real-world deployment - directly informing the forecasting framework project.
BSc Physics - University of Glasgow, 2018 – 2021
Applied advanced calculus, linear algebra, probability theory, and statistical inference to complex physical datasets.
Developed strong mathematical foundations in error analysis, computational modelling, and scientific reasoning that underpin current data science practice.

// ADDITIONAL PORTFOLIO, available at: monoapp.uk
Mono, a distraction-free video library
Built a local privacy-centric video library in Rust, SQLite, and Tauri; published to the Microsoft Store.
Engineered a live recursive filesystem scanner that indexes high-volume video directories and observes changes in real time, keeping search and browse results disk-consistent without manual rescans.
Designed a background preview pipeline using an embedded mpv engine to generate thumbnails, hover previews, and scrub frames - all cached, versioned, and self-healing.
Mono for YouTube
Built and published a browser extension that removes YouTube's recommendation engine, dark patterns, and distracting UI elements using pure CSS; published to the Chome Web Store and Firefox Add-ons.
Full product ownership: ideation, development, distribution, and post-launch support across two browser ecosystems.
Acquired and retained 1000+ active users, sustained through ongoing maintenance and iterative improvement based on real usage and user feedback.

// EXPERIENCE
Software Developer - Totalmobile Ltd, 2023 – Present
Optimised backend data processing and SQL logic for large-scale datasets, improving query throughput and pipeline reliability in a production environment.
Engineered automated data validation protocols for RESTful APIs ensuring high data integrity across downstream consumers.
Collaborated in an agile engineering team, contributing to code reviews, sprint planning, and production deployments.
Software Developer - Culina Group, 2022 – 2023
Designed and deployed ETL pipelines in T-SQL to migrate and normalise logistics data across platforms, improving data quality and accessibility for analytical use.
Data & Analytics Intern - Capita plc, 2022
Developed foundational data engineering pipelines and applied machine learning techniques in Python to solve business-centric data problems across large enterprise datasets.

// TECHNICAL SKILLS
Languages & Libraries: Python (pandas, NumPy, scikit-learn, statsmodels, XGBoost, Plotly, ruptures), SQL (T-SQL, PostgreSQL, SQLite), Rust (Tauri, rusqlite, walkdir), JavaScript (ES6+, Vanilla JS)
Machine Learning & Statistics: Time Series Forecasting (SARIMA, SARIMAX), Walk-Forward Cross-Validation, Changepoint Detection, Model Comparison & Selection, Hypothesis Testing (Binomial Test), Correlation Analysis, Multicollinearity Detection, Hyperparameter Tuning (Grid Search)
Mathematical Foundations: Linear Algebra, Statistical Inference, Probability Theory
Data Engineering: ETL Pipeline Design, RESTful API Integration, Data Validation, Production ML Constraints, Local-First Database Architecture
Tools & Platforms: Git, Jupyter, Google Colab, VS Code, GitHub, Tauri CLI, Node.js
Product Development: CSS Architecture, Browser Extension Development, UI/UX Design, Desktop App Development, Accessible Design (WCAG AA), State-Driven UI
