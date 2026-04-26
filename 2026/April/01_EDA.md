# Dissecting Turbofan Engine Failures: An Exploratory Data Analysis
**Data URL:** [NASA C-MAPSS Turbofan Engine Degradation Dataset (Kaggle)](https://www.kaggle.com/datasets/behrad3d/nasa-cmaps)

*How do you predict when an aircraft engine will fail — before it does?*

This writeup documents the exploratory data analysis of NASA's **C-MAPSS Turbofan Engine Degradation Simulation Dataset**. The goal is to understand the data deeply enough and build a model that predicts **Remaining Useful Life (RUL)** (i.e., how many operational cycles an engine has before it breaks down).

## About the Dataset

The C-MAPSS dataset simulates a fleet of turbofan engines, each running until failure. Each engine is instrumented with **21 sensors** and operates under **3 operational settings**. The data is split into 4 sub-datasets, each with a different combination of operating conditions and fault modes:

| Sub-dataset | Train Engines | Test Engines | Operating Conditions | Fault Modes |
|---|---|---|---|---|
| FD001 | 100 | 100 | 1 (Sea Level) | 1 (HPC Degradation) |
| FD002 | 260 | 259 | 6 | 1 (HPC Degradation) |
| FD003 | 100 | 100 | 1 (Sea Level) | 2 (HPC + Fan Degradation) |
| FD004 | 248 | 249 | 6 | 2 (HPC + Fan Degradation) |

Each sub-dataset contains three file types:

- **`train_FD00X.txt`** — Run-to-failure data. Every engine runs until it dies.
- **`test_FD00X.txt`** — Truncated data, the time series is cut off before failure. Here, the model must predict how much life is left.
- **`RUL_FD00X.txt`** — The label - One number per test engine (i.e., the true remaining cycles at the point of truncation).

My analysis so far, focuses on **FD001** — the initial (and perhaps the simplest) subset with one operating condition and one fault mode. I have started with this subset to build an intuition before tackling complex ones.

## Loading the Data

The raw files are space-separated with no header row and trailing whitespace that creates phantom empty columns. Hence, explicit column naming is required. Also, it is on my personal wishlist to acquaint myself with Polars, hence I deliberately chose to use Polars for data manipulation.

```python
train_test_columns = [
    "unit number", "time, in cycles",
    "operational setting 1", "operational setting 2", "operational setting 3",
    "sensor measurement 1", "sensor measurement 2", ..., "sensor measurement 21",
]

df = pl.read_csv(file_path, has_header=False, separator=" ", new_columns=columns)
# Drop the trailing empty columns (created by trailing spaces)
df = df.drop(["column_27", "column_28"])
```
Subsequently, I stacked multiple sub-datasets together with `pl.DataFrame.vstack()`, and included a `desc` column to the incoming DataFrame **before** stacking. This helps in distinguishing the subsets (e.g. FD001, FD002, etc.). Here's what I did:

```python
df = df.with_columns(pl.lit(suffix).alias("desc")) # `pl.lit` will create a column with literal values stored in `suffix` and rename the column to `desc`. 
df_train = df_train.vstack(df)
```
I learnt that Polars always goes with references like `pl.with_column` to handle DataFrame modifications. More such expressions to follow. This gave me a flavour of how it is working with Polars.

In the training data, each engine runs to failure. The maximum cycle number per engine is its total lifespan. The **Remaining Useful Life**(RUL) at any given cycle is therefore:

```
RUL = max_cycle - current_cycle
```

There's a critical design choice: **capping RUL at 125 cycles** that I observed in the community linked to this competition. The reason, according to some, is that the sensors don't start showing degradation early in the life cycle. Degradation becomes detectable in the sensor data roughly around 125 cycles before failure, as observed empirically in the data. So, the RUL target is capped at 125 to prevent the model from trying to distinguish between indistinguishable healthy states.

Source to notebooks that use this trick: [link1](https://www.kaggle.com/code/carlkirstein/predictive-maintenance-nasa-turbofan-regression) [link2](https://www.kaggle.com/code/atabakrezqi/predictive-maintenance-nasa-turbofan-explained)

```python
df_train = df_train.with_columns(
    rul=pl.col("max_cycle_time") - pl.col("time, in cycles")
)
df_train = df_train.with_columns(
    rul=pl.col("rul").clip(lower_bound=0, upper_bound=125)
)
```

| Engine #1 (dies at 192) | Cycle 1 | Cycle 67 | Cycle 100 | Cycle 191 |
|---|---|---|---|---|
| Raw RUL | 191 | 125 | 92 | 1 |
| Capped RUL | **125** | **125** | 92 | 1 |

Imagine a flat portion (RUL = 125) that represents the "healthy plateau." The declining portion represents measurable degradation.

## Engine Life Cycle Distribution

With 100 engines in FD001, we can visualize the distribution of lifetimes:

```python
engine_lifetimes = df_train_fd001.group_by("unit number").agg(
    pl.col("max_cycle_time").max()
)
plt.hist(engine_lifetimes["max_cycle_time"].to_list(), bins=20, edgecolor="black")
plt.xlabel("Max Cycles crossed before Failure")
plt.ylabel("Number of Engines")
plt.title("Engine Lifetime Distribution")
plt.savefig("engine_max_lifetime.png")
```

![Engine Lifetime Distribution](images/engine_max_lifetime.png)

The distribution tells us that engine lifetimes in FD001 range roughly from **128 to 362 cycles**, a mix of short-lived and long-lived engines.

## The Dead Sensors

Again, the community has some useful information here. Not all 21 sensors are informative. Some are constant throughout the cycles, for a given operating condition. My initial guess was to simply check for zero standard deviation for each sensor. But the community says otherwise (Ya, I sort of cheated by reading through their insights. But its just a learning exercise for me, hence there are no rules here.). To be clear, here's my first attempt:

```python
if df[col].std() == 0.0: # global standard deviation
    dead_sensors.append(col)
```

Problem is when all 4 sub-datasets are mixed together, the global std might be non-zero even though the sensor is constant within a particular subset.
I had to group them by engine id (`unit number`) to bring this out, 

```python
sensor_std = df.group_by("unit number").agg(pl.col(col).std())
```

But there's one more problem. Engine IDs are reused across sub-datasets! Say, for example, Engine #1 from FD001 and Engine #1 from FD002 get merged into the same group. What do I do? I have to group them by sub-dataset,

```python
sensor_std_by_engine = df.group_by(["desc"]).agg(pl.col(col).std())
if (sensor_std_by_engine[col] < 1e-2).any():
    dead_sensors.append(col)
```

This correctly identifies the **7 dead sensors** in FD001: **sensors 1, 5, 6, 10, 16, 18, and 19**. After dead sensor removal, FD001 goes from 21 sensor columns down to **14 active sensors**.

## Sensor Behaviour Over Time
This is where the analysis gets interesting. Plotting each sensor's reading over an engine's lifetime as a *line plot* — `time, in cycles` on the X-axis, sensor value on the Y-axis.

### Single Engine Lifecycle

Plotting all 14 active sensors for Engine #1 immediately reveals which sensors trend as the engine degrades:

```python
def plot_single_engine_lifecycle(df_engine, sensor_col, time_col):
    plt.figure(figsize=(18, 24))
    for i, sensor in enumerate(sensor_col):
        plt.subplot(math.ceil(len(sensor_col) / 3), 3, i + 1)
        plt.plot(df_engine[time_col], df_engine[sensor])
        plt.title(sensor)
        plt.xlabel("Time in Cycles")
        plt.ylabel("Sensor Measurement")
    plt.tight_layout()
    plt.savefig("single_engine_lifecycle.png")
```

Sensors that show a clear upward or downward trend may be considered as degradation indicators. Sensors that stay flat with noise aren't helpful (yet?).
Now, I scale this to multiple engines to find out if the pattern is consistent across the other engines.

```python
def plot_multiple_engine_lifecycle(df_engines, sensor_col, time_col, n_engines=5):
    fig, axes = plt.subplots(math.ceil(len(sensor_col) / 3), 3, figsize=(18, 24))
    axes = axes.flatten()
    engine_ids = df_engines["unit number"].unique().sort().head(n_engines).to_list()

    for engine_id in engine_ids:
        df_engine = df_engines.filter(pl.col("unit number") == engine_id)
        for i, sensor in enumerate(sensor_col):
            axes[i].plot(
                df_engine[time_col].to_list(),
                df_engine[sensor].to_list(),
                alpha=0.5,
                label=f"Engine {engine_id}",
            )
            axes[i].set_title(sensor)

    axes[0].legend(fontsize=6)
    plt.tight_layout()
    plt.savefig("multi_engine_lifecycle.png")
```

![Multi-Engine Sensor Overlay](images/multi_engine_lifecycle.png)

**Key insight:** Most sensors show correlated degradation trajectories across the selection given by `n_engines`. i.e., the lines move in the same direction, at roughly the same rate. However, sensors 9 and 14 show scattered traces. i.e., each engine starts at a different baseline and follows a different path.

The answer to this may be interpreted from NASA documentation (Ya, the community saved me once again!):

> *"Each engine starts with different degrees of initial wear and manufacturing variation."*

Sensors 9 and 14 are perhaps sensitive to this engine-specific initial condition. These two sensors may need a separate analysis. But that's for later.


The analysis so far has given me a strong basis to go further into deeper analysis, and take more inspiration from the top notebooks out there on Kaggle.

- Correlation Analysis for sensors
- How do sensors correlate with RUL
- Any feature engineering to be done?
