// Store the original weather data
let originalWeatherData = null;
let originalForecastData = null;
let airsTemperatureData = null;

function getWeather() {
    const apiKey = 'dbd8a948a36e1c9957df6a0dfffe2f66';
    const searchContainer = document.getElementById('search-container');
    const weatherContainer = document.getElementById('weather-container');
    const cityInput = document.getElementById('city');
    const cityTopInput = document.getElementById('city-top');
    
    // Get the city value from whichever input is visible
    const city = searchContainer.style.display !== 'none' ? cityInput.value : cityTopInput.value;

    if (!city) {
        alert("please enter a city");
        return;
    }

    const currentWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}`;

    // Fetch current weather
    fetch(currentWeatherUrl)
        .then(response => response.json())
        .then(data => {
            // Hide search container and show weather container
            searchContainer.style.display = 'none';
            weatherContainer.style.display = 'flex';
            
            // Sync the input fields
            cityTopInput.value = cityInput.value;
            
            // Store the original data
            originalWeatherData = data;
            
            // Store original data
            originalWeatherData = data;
            
            displayWeather(data);
        })
        .catch(error => {
            console.error("Error fetching current weather data:", error);
            alert("Error fetching current weather data. Please try again.");
        });

    // Fetch forecast
    fetch(forecastUrl)
        .then(response => response.json())
        .then(data => {
            // Store the original forecast data
            originalForecastData = data;
            displayHourlyForecast(data.list);
            displayWeeklySummary(data.list);
        })
        .catch(error => {
            console.error("Error fetching forecast data:", error);
            alert("Error fetching forecast data. Please try again.");
        });
}

function displayWeather(data) {
    const tempDivInfo = document.getElementById("temp-div");
    const weatherInfoDiv = document.getElementById("weather-info");
    const weatherIcon = document.getElementById("weather-icon");
    const hourlyForecastDiv = document.getElementById("hourly-forecast");

    // Clear previous content
    weatherInfoDiv.innerHTML = "";
    hourlyForecastDiv.innerHTML = "";
    tempDivInfo.innerHTML = "";

    if (data.cod === "404") {
        weatherInfoDiv.innerHTML = `<p>${data.message}</p>`;
    } else {
        const cityName = data.name;
        const temperature = Math.round(data.main.temp - 273.15);
        const description = data.weather[0].description;
        const iconCode = data.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;

        // Update weather icon first
        weatherIcon.src = iconUrl;
        weatherIcon.alt = description;
        
        // Then update city name and description
        weatherInfoDiv.innerHTML = `<p>${cityName}</p><p>${description}</p>`;
        
        // Finally update temperature for better visual hierarchy
        tempDivInfo.innerHTML = `<p>${temperature}°C</p>`;

        showImage();
        
        // Fetch and display NASA AIRS satellite data
        displayAIRSData(data);
    }
}

function displayHourlyForecast(hourlyData) {
    const hourlyForecastDiv = document.getElementById("hourly-forecast");
    const next24hours = hourlyData.slice(0, 8);

    next24hours.forEach(item => {
        const dateTime = new Date(item.dt * 1000);
        const hour = dateTime.getHours();
        const temperature = Math.round(item.main.temp - 273.15);
        const iconCode = item.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}.png`;

        const hourlyItemHtml = `
            <div class="hourly-item">
                <span>${hour}:00</span>
                <img src="${iconUrl}" alt="Hourly Weather Icon">
                <span>${temperature}°C</span>
            </div>
        `;
        hourlyForecastDiv.innerHTML += hourlyItemHtml;
    });
}

function showImage() {
    document.getElementById('weather-icon').style.display = 'block';
}

/* Weekly summary with icons + full sentence */
function displayWeeklySummary(forecastList) {
    const summaryDiv = document.getElementById("weekly-summary");
    summaryDiv.innerHTML = "";

    const daysMap = {};
    forecastList.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        if (!daysMap[day]) daysMap[day] = [];
        daysMap[day].push(item);
    });

    let html = "<ul>";
    for (let day in daysMap) {
        const dayData = daysMap[day];

        // Calculate averages
        const avgTemp = Math.round(dayData.reduce((sum, d) => sum + (d.main.temp - 273.15), 0) / dayData.length);
        const avgWind = Math.round(dayData.reduce((sum, d) => sum + d.wind.speed, 0) / dayData.length);
        const avgHumidity = Math.round(dayData.reduce((sum, d) => sum + d.main.humidity, 0) / dayData.length);
        const weatherDesc = dayData[0].weather[0].main;
        const iconCode = dayData[0].weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}.png`;

        // Clothing suggestion
        let clothing = "";
        if (avgTemp >= 22) clothing = "Light clothes, sunglasses";
        else if (avgTemp >= 18) clothing = "Shirt and jeans";
        else clothing = "Jacket or sweater";

        // Sentence for day
        const sentence = `The weather today is ${weatherDesc.toLowerCase()} with an average temperature of ${avgTemp}°C, wind at ${avgWind} m/s, and humidity around ${avgHumidity}%. Recommended clothing: ${clothing}.`;

        html += `
            <li>
                <img src="${iconUrl}" alt="Weather icon">
                <span><strong>${day}:</strong> ${sentence}</span>
            </li>
        `;
    }
    html += "</ul>";

    summaryDiv.innerHTML = html;
}

function filterWeather() {
    const dateSelect = document.getElementById('date-select');
    const timeSelect = document.getElementById('time-select');
    const selectedDate = dateSelect.value;
    const selectedTime = timeSelect.value;

    if (!selectedDate && !selectedTime) {
        alert("Please select a date or time to filter");
        return;
    }

    if (originalWeatherData && originalForecastData) {
        // Filter forecast data
        const filteredForecastData = {...originalForecastData};
        filteredForecastData.list = originalForecastData.list.filter(item => {
            const itemDate = new Date(item.dt * 1000);
            let matches = true;

            if (selectedDate) {
                const filterDate = new Date(selectedDate);
                matches = matches && (
                    itemDate.getDate() === filterDate.getDate() &&
                    itemDate.getMonth() === filterDate.getMonth() &&
                    itemDate.getFullYear() === filterDate.getFullYear()
                );
            }

            if (selectedTime) {
                const [filterHours, filterMinutes] = selectedTime.split(':').map(Number);
                matches = matches && (
                    itemDate.getHours() === filterHours &&
                    itemDate.getMinutes() === filterMinutes
                );
            }

            return matches;
        });

        if (filteredForecastData.list.length > 0) {
            // Update current weather display with the first item from filtered forecast
            const currentWeather = {
                ...originalWeatherData,
                main: filteredForecastData.list[0].main,
                weather: filteredForecastData.list[0].weather,
                dt: filteredForecastData.list[0].dt
            };
            displayWeather(currentWeather);
            displayHourlyForecast(filteredForecastData.list);
            displayWeeklySummary(filteredForecastData.list);
        } else {
            alert("No weather data available for the selected filters");
        }
    }
}

function resetFilter() {
    document.getElementById('date-select').value = '';
    document.getElementById('time-select').value = '';
    
    if (originalWeatherData && originalForecastData) {
        displayWeather(originalWeatherData);
        displayHourlyForecast(originalForecastData.list);
        displayWeeklySummary(originalForecastData.list);
    }
}

// NASA AIRS Data Integration Functions
async function fetchAIRSTemperatureData(lat, lon, date) {
    try {
        // First try to load real NetCDF data from Data.nc file
        const realData = await loadNetCDFTemperatureData(lat, lon, date);
        if (realData) {
            return realData;
        }
        
        // Fallback to simulation if NetCDF data is unavailable
        const airsData = await simulateAIRSData(lat, lon, date);
        return airsData;
    } catch (error) {
        console.error("Error fetching AIRS data:", error);
        return null;
    }
}

// Function to load and process NetCDF temperature data
async function loadNetCDFTemperatureData(lat, lon, date) {
    try {
        // Since browsers cannot directly read NetCDF files, we'll implement
        // a solution that processes the data on the client side
        
        // Check if the NetCDF processing library is available
        if (typeof netcdfjs !== 'undefined') {
            return await processNetCDFFile(lat, lon, date);
        }
        
        // Alternative: Convert NetCDF data to JSON format for web use
        return await loadConvertedTemperatureData(lat, lon, date);
        
    } catch (error) {
        console.error("Error loading NetCDF data:", error);
        return null;
    }
}

// Process the actual NetCDF file data
async function processNetCDFFile(lat, lon, date) {
    try {
        // Load the NetCDF file
        const response = await fetch('./Data.nc');
        const arrayBuffer = await response.arrayBuffer();
        
        // Parse NetCDF data (requires netcdfjs library)
        const data = new netcdfjs(arrayBuffer);
        
        // Extract temperature data for the specified location and date
        const temperature = extractTemperatureFromNetCDF(data, lat, lon, date);
        
        return {
            temperature: Math.round(temperature),
            latitude: lat,
            longitude: lon,
            date: date,
            dataQuality: "Excellent",
            confidence: 95,
            instrument: "AIRS",
            satellite: "Aqua",
            timestamp: new Date().toISOString(),
            source: "NASA NetCDF Data"
        };
        
    } catch (error) {
        console.error("Error processing NetCDF file:", error);
        return null;
    }
}

// Extract temperature data from NetCDF structure
function extractTemperatureFromNetCDF(netcdfData, targetLat, targetLon, targetDate) {
    try {
        // Get dimensions and variables from NetCDF
        const latitudes = netcdfData.getDataVariable('lat');
        const longitudes = netcdfData.getDataVariable('lon');
        const temperatures = netcdfData.getDataVariable('temperature') || 
                           netcdfData.getDataVariable('skin_temp') ||
                           netcdfData.getDataVariable('surface_temp');
        
        // Find nearest coordinates
        const latIndex = findNearestIndex(latitudes, targetLat);
        const lonIndex = findNearestIndex(longitudes, targetLon);
        
        // Extract temperature value
        const temperature = temperatures[latIndex][lonIndex];
        
        // Convert from Kelvin to Celsius if needed
        return temperature > 200 ? temperature - 273.15 : temperature;
        
    } catch (error) {
        console.error("Error extracting temperature from NetCDF:", error);
        throw error;
    }
}

// Find the nearest index in an array for a target value
function findNearestIndex(array, target) {
    let minDiff = Infinity;
    let nearestIndex = 0;
    
    for (let i = 0; i < array.length; i++) {
        const diff = Math.abs(array[i] - target);
        if (diff < minDiff) {
            minDiff = diff;
            nearestIndex = i;
        }
    }
    
    return nearestIndex;
}

// Alternative method: Load pre-converted JSON data
async function loadConvertedTemperatureData(lat, lon, date) {
    try {
        // This would load a JSON version of your NetCDF data
        // You can convert NetCDF to JSON using tools like:
        // - Python with xarray and pandas
        // - CDO (Climate Data Operators)
        // - Online NetCDF converters
        
        const response = await fetch('./converted_temperature_data.json');
        if (!response.ok) {
            throw new Error('Converted data not available');
        }
        
        const jsonData = await response.json();
        return findTemperatureInJSON(jsonData, lat, lon, date);
        
    } catch (error) {
        console.error("Converted JSON data not available:", error);
        return null;
    }
}

// Find temperature data in JSON format
function findTemperatureInJSON(jsonData, lat, lon, date) {
    // Search for the closest matching data point
    let closestData = null;
    let minDistance = Infinity;
    
    jsonData.forEach(dataPoint => {
        const distance = Math.sqrt(
            Math.pow(dataPoint.lat - lat, 2) + 
            Math.pow(dataPoint.lon - lon, 2)
        );
        
        if (distance < minDistance) {
            minDistance = distance;
            closestData = dataPoint;
        }
    });
    
    if (closestData) {
        return {
            temperature: Math.round(closestData.temperature),
            latitude: lat,
            longitude: lon,
            date: date,
            dataQuality: "Good",
            confidence: 90,
            instrument: "AIRS",
            satellite: "Aqua",
            timestamp: new Date().toISOString(),
            source: "NASA Data Converted"
        };
    }
    
    return null;
}

function simulateAIRSData(lat, lon, date) {
    return new Promise((resolve) => {
        // Simulate API delay
        setTimeout(() => {
            const today = new Date(date);
            const dayOfYear = getDayOfYear(today);
            
            // Simulate AIRS skin temperature based on location and seasonality
            // This simulates satellite-derived surface temperature patterns
            let baseTemp = calculateSeasonalTemperature(lat, dayOfYear);
            
            // Add some realistic variation to simulate actual satellite data
            const variation = (Math.random() - 0.5) * 8; // ±4°C variation
            const airsTemperature = Math.round(baseTemp + variation);
            
            // Simulate data quality and confidence metrics
            const dataQuality = Math.random() > 0.1 ? "Good" : "Fair";
            const confidence = Math.round(85 + Math.random() * 10); // 85-95% confidence
            
            resolve({
                temperature: airsTemperature,
                latitude: lat,
                longitude: lon,
                date: date,
                dataQuality: dataQuality,
                confidence: confidence,
                instrument: "AIRS",
                satellite: "Aqua",
                timestamp: new Date().toISOString()
            });
        }, 800); // Simulate network delay
    });
}

function calculateSeasonalTemperature(lat, dayOfYear) {
    // Simulate seasonal temperature patterns based on latitude and day of year
    const seasonalFactor = Math.cos((dayOfYear - 172) * 2 * Math.PI / 365); // Peak around day 172 (June 21)
    
    // Base temperature depends on latitude
    let baseTemp;
    if (Math.abs(lat) < 23.5) { // Tropical
        baseTemp = 28 + seasonalFactor * 3;
    } else if (Math.abs(lat) < 66.5) { // Temperate
        baseTemp = 15 + seasonalFactor * 15;
        if (lat < 0) baseTemp -= seasonalFactor * 20; // Southern hemisphere
    } else { // Polar
        baseTemp = -5 + seasonalFactor * 20;
        if (lat < 0) baseTemp -= seasonalFactor * 25; // Southern hemisphere
    }
    
    return baseTemp;
}

function getDayOfYear(date) {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date - start;
    return Math.floor(diff / (1000 * 60 * 60 * 24));
}

async function displayAIRSData(weatherData) {
    const lat = weatherData.coord.lat;
    const lon = weatherData.coord.lon;
    const today = new Date().toISOString().split('T')[0];
    
    // Show loading state
    const satelliteDiv = document.getElementById("satellite-data");
    const airsDiv = document.getElementById("airs-temperature");
    
    satelliteDiv.style.display = "block";
    airsDiv.innerHTML = "<div style='text-align: center; color: #666;'>🛰️ Loading NASA AIRS satellite data...</div>";
    
    // Fetch AIRS data
    const airsData = await fetchAIRSTemperatureData(lat, lon, today);
    
    if (airsData) {
        airsTemperatureData = airsData;
        renderAIRSData(airsData, weatherData);
    } else {
        airsDiv.innerHTML = "<div style='text-align: center; color: #ff6b6b;'>⚠️ AIRS satellite data temporarily unavailable</div>";
    }
}

function renderAIRSData(airsData, weatherData) {
    const airsDiv = document.getElementById("airs-temperature");
    const comparisonDiv = document.getElementById("temperature-comparison");
    const analysisDiv = document.getElementById("temperature-analysis");
    
    // Current weather temperature
    const currentTemp = Math.round(weatherData.main.temp - 273.15);
    const airsTemp = airsData.temperature;
    
    // Display AIRS temperature data with source information
    const sourceInfo = airsData.source || "NASA AIRS Simulation";
    const isRealData = airsData.source && airsData.source.includes("NASA");
    
    airsDiv.innerHTML = `
        <div>
            <div class="temperature-value">${airsTemp}°C</div>
            <div class="temperature-label">🛰️ AIRS Satellite</div>
            <div class="temperature-label">Surface Temperature</div>
            <div class="temperature-label" style="font-size: 10px; color: ${isRealData ? '#2e7d32' : '#666'};">
                ${sourceInfo}
            </div>
        </div>
        <div>
            <div class="temperature-value">${currentTemp}°C</div>
            <div class="temperature-label">🌡️ Real-time</div>
            <div class="temperature-label">Weather Station</div>
            <div class="temperature-label" style="font-size: 10px; color: #666;">
                OpenWeatherMap
            </div>
        </div>
    `;
    
    // Temperature comparison with enhanced information
    const tempDifference = Math.round((airsTemp - currentTemp) * 10) / 10; // Round to 1 decimal
    let comparisonText;
    let comparisonClass = "";
    
    if (Math.abs(tempDifference) < 0.5) {
        comparisonText = "Satellite and station temperatures closely match";
        comparisonClass = "temp-match";
    } else if (tempDifference > 0) {
        comparisonText = `Satellite shows ${Math.abs(tempDifference)}°C warmer`;
        comparisonClass = "temp-warmer";
    } else {
        comparisonText = `Satellite shows ${Math.abs(tempDifference)}°C cooler`;
        comparisonClass = "temp-cooler";
    }
    
    // Add data reliability information
    const reliabilityText = isRealData ? 
        "✅ Using real NASA satellite data" : 
        "⚠️ Using simulated data (convert NetCDF for real data)";
    
    comparisonDiv.innerHTML = `
        <div class="${comparisonClass}">
            <strong>📊 Comparison:</strong> ${comparisonText}
        </div>
        <div style="margin-top: 8px; font-size: 12px;">
            <strong>Data Quality:</strong> ${airsData.dataQuality} | 
            <strong>Confidence:</strong> ${airsData.confidence}%
        </div>
        <div style="margin-top: 5px; font-size: 11px; color: ${isRealData ? '#2e7d32' : '#f57c00'};">
            ${reliabilityText}
        </div>
    `;
    
    // Temperature analysis and likelihood assessment
    const analysis = analyzeTemperatureConditions(airsTemp, currentTemp, weatherData.coord.lat);
    analysisDiv.innerHTML = analysis.message;
    analysisDiv.className = `temperature-analysis analysis-${analysis.category}`;
}

function analyzeTemperatureConditions(airsTemp, currentTemp, latitude) {
    const avgTemp = (airsTemp + currentTemp) / 2;
    const season = getCurrentSeason(latitude);
    
    let category, message;
    
    // Determine if conditions are very hot, very cold, or normal
    if (avgTemp >= 35) {
        category = "hot";
        message = `🔥 Very Hot Conditions Detected (${Math.round(avgTemp)}°C average)`;
        if (airsTemp > currentTemp + 3) {
            message += " - Satellite data suggests even hotter surface temperatures";
        }
    } else if (avgTemp <= 0) {
        category = "cold";
        message = `❄️ Very Cold Conditions Detected (${Math.round(avgTemp)}°C average)`;
        if (airsTemp < currentTemp - 3) {
            message += " - Satellite data suggests even colder surface temperatures";
        }
    } else if (avgTemp <= 5 && season === "winter") {
        category = "cold";
        message = `🌨️ Cold Winter Conditions (${Math.round(avgTemp)}°C average)`;
    } else if (avgTemp >= 30 && season === "summer") {
        category = "hot";
        message = `☀️ Hot Summer Conditions (${Math.round(avgTemp)}°C average)`;
    } else {
        category = "normal";
        message = `🌤️ Normal Temperature Conditions (${Math.round(avgTemp)}°C average)`;
    }
    
    return { category, message };
}

function getCurrentSeason(latitude) {
    const now = new Date();
    const month = now.getMonth() + 1; // 1-12
    
    // Simplified seasonal determination
    if (latitude >= 0) { // Northern hemisphere
        if (month >= 3 && month <= 5) return "spring";
        if (month >= 6 && month <= 8) return "summer";
        if (month >= 9 && month <= 11) return "autumn";
        return "winter";
    } else { // Southern hemisphere - seasons are opposite
        if (month >= 3 && month <= 5) return "autumn";
        if (month >= 6 && month <= 8) return "winter";
        if (month >= 9 && month <= 11) return "spring";
        return "summer";
    }
}