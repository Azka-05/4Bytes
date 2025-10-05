document.addEventListener('DOMContentLoaded', () => {
    const chatBox = document.getElementById('chatBox');
    const chatInput = document.getElementById('chatInput');
    const sendButton = document.getElementById('sendButton');
    const apiKey = 'dbd8a948a36e1c9957df6a0dfffe2f66';
    let userCity = null;

    function addMessage(message, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
        messageDiv.textContent = message;
        chatBox.appendChild(messageDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    // List of major UK cities
    const ukCities = [
        "London", "Birmingham", "Manchester", "Leeds", "Liverpool", "Newcastle",
        "Sheffield", "Bristol", "Nottingham", "Leicester", "Cardiff", "Belfast",
        "Edinburgh", "Glasgow", "Aberdeen", "Cambridge", "Oxford", "Brighton",
        "Portsmouth", "Southampton", "York", "Bath", "Norwich", "Plymouth"
    ];

    function isUKCity(city) {
        return ukCities.some(ukCity => ukCity.toLowerCase() === city.toLowerCase());
    }

    async function getCityWeather(city) {
        try {
            if (!isUKCity(city)) {
                throw new Error('non-uk-city');
            }

            const currentWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city},UK&appid=${apiKey}`;
            const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city},UK&appid=${apiKey}`;

            const [currentResponse, forecastResponse] = await Promise.all([
                fetch(currentWeatherUrl),
                fetch(forecastUrl)
            ]);

            const currentData = await currentResponse.json();
            const forecastData = await forecastResponse.json();

            if (currentData.cod === '404' || forecastData.cod === '404') {
                throw new Error('City not found');
            }

            return { current: currentData, forecast: forecastData };
        } catch (error) {
            throw error;
        }
    }

    function kelvinToCelsius(kelvin) {
        return Math.round(kelvin - 273.15);
    }

    function getDayName(date) {
        return new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    }

    function generateInitialGreeting() {
        const greetings = [
            "👋 Hello! I'm your UK weather assistant. I can help you with weather information for cities across the United Kingdom.",
            "",
            "You can ask me about:",
            "• Current weather in any UK city",
            "• Weather forecast for the next 5 days",
            "• What to wear based on the weather",
            "",
            "For example, try:",
            "• What's the weather in London?",
            "• Show me the forecast for Manchester",
            "• What should I wear in Edinburgh today?",
            "",
            "Available UK cities include: London, Birmingham, Manchester, Leeds, Liverpool, and many more!"
        ];
        addMessage(greetings.join('\n'));
    }

    async function getWeatherResponse(message) {
        const lowerMessage = message.toLowerCase();

        // Extract city from the message and validate it's a UK city
        if (!userCity) {
            // Look for city after "in" (e.g., "weather in London")
            let cityMatch = lowerMessage.match(/in ([a-zA-Z\s]+)(?:$|\?)/);
            
            // Look for city at the start (e.g., "London weather")
            if (!cityMatch) {
                cityMatch = lowerMessage.match(/^([a-zA-Z\s]+?) (?:weather|temperature|forecast)/);
            }
            
            // Look for just a city name
            if (!cityMatch && /^[a-zA-Z\s]+$/.test(message.trim())) {
                userCity = message.trim();
            } else if (cityMatch) {
                userCity = cityMatch[1].trim();
            }
        }

        // If we still don't have a city and they're not asking about clothes
        if (!userCity && !lowerMessage.includes('wear')) {
            if (lowerMessage.includes('hi') || lowerMessage.includes('hello') || lowerMessage.includes('hey')) {
                return "Hello! I'm your weather assistant. Which city would you like to know the weather for?";
            }
            return "To get started, please tell me which city you'd like to know about. For example, you can say 'London' or 'weather in Paris'.";
        }

        try {
            const weatherData = await getCityWeather(userCity);
            
            // Weather next week (5-day forecast)
            if (lowerMessage.includes('weather') && (lowerMessage.includes('next week') || lowerMessage.includes('forecast'))) {
                let response = `Here's the 5-day weather forecast for ${userCity}:\n\n`;
                const uniqueDays = {};
                
                weatherData.forecast.list.forEach(forecast => {
                    const day = getDayName(forecast.dt * 1000);
                    if (!uniqueDays[day]) {
                        uniqueDays[day] = {
                            temp: kelvinToCelsius(forecast.main.temp),
                            condition: forecast.weather[0].description
                        };
                    }
                });

                Object.entries(uniqueDays).forEach(([day, data]) => {
                    response += `${day}: ${data.temp}°C, ${data.condition}\n`;
                });
                
                return response;
            }
            
            // What to wear tomorrow
            if (lowerMessage.includes('wear') && (lowerMessage.includes('tomorrow') || lowerMessage.includes('today'))) {
                const temp = kelvinToCelsius(weatherData.current.main.temp);
                const condition = weatherData.current.weather[0].description;
                const rain = condition.includes('rain');
                const snow = condition.includes('snow');
                
                let response = `For ${userCity}, with ${temp}°C and ${condition}, I recommend:\n\n`;
                
                if (temp > 25) {
                    response += "- Light, breathable clothing\n- Short sleeves\n- Shorts or light pants\n- Don't forget sunscreen!";
                } else if (temp > 20) {
                    response += "- Light clothing\n- T-shirt or short sleeves\n- Light pants or shorts";
                } else if (temp > 15) {
                    response += "- Light layers\n- Long sleeves\n- Light jacket or sweater";
                } else if (temp > 10) {
                    response += "- Warm layers\n- Light coat\n- Long pants\n- Light scarf";
                } else {
                    response += "- Warm coat\n- Sweater\n- Warm pants\n- Scarf, gloves, and hat";
                }

                if (rain) {
                    response += "\n- Don't forget an umbrella!\n- Water-resistant shoes";
                }
                if (snow) {
                    response += "\n- Waterproof boots\n- Warm, waterproof coat";
                }

                return response;
            }

            // Current weather
            if (lowerMessage.includes('weather') || lowerMessage.includes('temperature')) {
                const temp = kelvinToCelsius(weatherData.current.main.temp);
                const condition = weatherData.current.weather[0].description;
                const humidity = weatherData.current.main.humidity;
                
                return `Current weather in ${userCity}:\n${temp}°C\n${condition}\nHumidity: ${humidity}%`;
            }

            return "I can help you with:\n- Current weather\n- 5-day forecast\n- What to wear today/tomorrow\n\nJust ask!";

        } catch (error) {
            if (error.message === 'non-uk-city') {
                userCity = null;
                return "I can only provide weather information for UK cities. Please try asking about a city in the United Kingdom.\n\nSome examples: London, Birmingham, Manchester, Leeds, Liverpool, Edinburgh, Glasgow, Cardiff, Belfast.";
            } else if (error.message === 'City not found') {
                userCity = null;
                return "I couldn't find that city. Please make sure you're asking about a UK city and try again.";
            }
            return "I'm having trouble getting the weather information right now. Please try again later.";
        }
    }

    async function handleSend() {
        const message = chatInput.value.trim();
        if (message) {
            addMessage(message, true);
            chatInput.value = '';
            
            // Show thinking message
            const thinkingMsg = document.createElement('div');
            thinkingMsg.className = 'message ai-message';
            thinkingMsg.textContent = 'Thinking...';
            chatBox.appendChild(thinkingMsg);
            
            try {
                const response = await getWeatherResponse(message);
                chatBox.removeChild(thinkingMsg);
                addMessage(response);
            } catch (error) {
                chatBox.removeChild(thinkingMsg);
                if (error.message.includes('fetch')) {
                    addMessage("I'm having trouble connecting to the weather service. Please check your internet connection and try again.");
                } else {
                    addMessage("I'm having trouble getting the weather information. Please try again.");
                }
            }
        }
    }

    // Add a function to handle the initial greeting
    function generateInitialGreeting() {
        const greetings = [
            "Hello! I'm your weather assistant. Ask me about:",
            "- Current weather in any city",
            "- Weather forecast for the next 5 days",
            "- What to wear based on the weather",
            "",
            "For example, try asking:",
            "• What's the weather in London?",
            "• What's the forecast for Paris?",
            "• What should I wear in New York today?"
        ];
        addMessage(greetings.join('\n'));
    }

    // Generate initial greeting when the chat loads
    generateInitialGreeting();

    // Event listeners
    sendButton.addEventListener('click', handleSend);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSend();
        }
    });

    // Clear the city when starting a new conversation about a different location
    chatInput.addEventListener('input', (e) => {
        const text = e.target.value.toLowerCase();
        if (text.includes('in ') && text.includes('weather')) {
            userCity = null;
        }
    });
});