"""
AgriConnect — AI Crop Doctor Knowledge Base & Constants.
Comprehensive plant pathology database for major Indian crops, diseases, symptoms,
organic remedies, chemical cures, and marketplace product mappings.
"""

CROPS_LIST = [
    {"code": "tomato", "name": "Tomato (टमाटर)", "icon": "🍅"},
    {"code": "cotton", "name": "Cotton (कपास)", "icon": "☁️"},
    {"code": "rice", "name": "Rice / Paddy (धान)", "icon": "🌾"},
    {"code": "wheat", "name": "Wheat (गेहूं)", "icon": "🌱"},
    {"code": "chilli", "name": "Chilli / Pepper (मिर्च)", "icon": "🌶️"},
    {"code": "potato", "name": "Potato (आलू)", "icon": "🥔"},
    {"code": "soybean", "name": "Soybean (सोयाबीन)", "icon": "🫘"},
    {"code": "sugarcane", "name": "Sugarcane (गन्ना)", "icon": "🎋"},
    {"code": "groundnut", "name": "Groundnut (मूंगफली)", "icon": "🥜"},
    {"code": "maize", "name": "Maize / Corn (मक्का)", "icon": "🌽"},
]

DISEASE_DATABASE = [
    # ── Tomato Diseases ──────────────────────────────────────────────
    {
        "id": "tomato_early_blight",
        "crop": "tomato",
        "crop_name": "Tomato",
        "disease_name": "Early Blight (अगेती झुलसा)",
        "scientific_name": "Alternaria solani",
        "pathogen_type": "Fungal",
        "severity": "MEDIUM",
        "default_confidence": 94.5,
        "symptoms": "Concentric dark brown to black rings ('target-board' pattern) on older lower leaves. Leaves turn yellow around spots and drop prematurely. Sunken dark spots on stems and fruit.",
        "organic_remedy": "• Spray Neem Oil (3000 ppm) @ 4-5 ml/L water with bio-soap.\n• Apply Trichoderma viride or Pseudomonas fluorescens @ 5g/L as foliar spray.\n• Mulch around the base of plants to prevent soil-splashing.",
        "chemical_remedy": "• Spray Mancozeb 75% WP @ 2.5 g/L or Chlorothalonil 75% WP @ 2 g/L.\n• For severe infection, use Azoxystrobin 18.2% + Difenoconazole 11.4% SC @ 1 ml/L.\n• Repeat spray at 10-12 days intervals.",
        "preventive_measures": "Maintain proper plant spacing (60x45 cm) for aeration. Practice 3-year crop rotation avoiding solanaceous crops. Avoid overhead sprinkler irrigation.",
        "recommended_products": [
            {"product_name": "Mancozeb 75% WP (Indofil M-45)", "brand": "Indofil", "price": 380, "unit": "500g", "category": "Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"},
            {"product_name": "Pure Cold Pressed Neem Oil (3000 PPM)", "brand": "AgriOrganics", "price": 290, "unit": "1L", "category": "Bio-Pesticide", "image_url": "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400"},
            {"product_name": "Amistar Top (Azoxystrobin + Difenoconazole)", "brand": "Syngenta", "price": 950, "unit": "200ml", "category": "Systemic Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"}
        ]
    },
    {
        "id": "tomato_late_blight",
        "crop": "tomato",
        "crop_name": "Tomato",
        "disease_name": "Late Blight (पछेती झुलसा)",
        "scientific_name": "Phytophthora infestans",
        "pathogen_type": "Oomycete / Fungal-like",
        "severity": "CRITICAL",
        "default_confidence": 96.0,
        "symptoms": "Water-soaked irregular pale green to dark brown lesions on leaves that rapidly enlarge. White cottony fungal growth on underside of leaves in humid mornings. Fruit develops greasy brown rot.",
        "organic_remedy": "• Spray Bordeaux mixture (1%) or Copper Hydroxide (2g/L).\n• Apply bio-formulation of Cow urine (10%) + Fermented butter-milk (5%) foliar spray.\n• Destroy and burn severely infected plants immediately.",
        "chemical_remedy": "• Spray Metalaxyl 8% + Mancozeb 64% WP (Ridomil Gold) @ 2.5 g/L.\n• Alternately spray Cymoxanil 8% + Mancozeb 64% WP (Curzate) @ 2 g/L.\n• Apply systemic fungicide Dimethomorph 50% WP @ 1 g/L during cool cloudy weather.",
        "preventive_measures": "Ensure ridge & furrow planting with good drainage. Avoid planting near infected potato crops. Spray prophylactic copper fungicide before wet cloudy spells.",
        "recommended_products": [
            {"product_name": "Ridomil Gold (Metalaxyl-M + Mancozeb)", "brand": "Syngenta", "price": 820, "unit": "500g", "category": "Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Copper Oxychloride 50% WP (Blitox)", "brand": "Tata Rallis", "price": 410, "unit": "500g", "category": "Contact Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },
    {
        "id": "tomato_leaf_curl",
        "crop": "tomato",
        "crop_name": "Tomato",
        "disease_name": "Tomato Leaf Curl Virus (पर्ण कुंचन विषाणु)",
        "scientific_name": "Tomato Yellow Leaf Curl Virus (ToLCV)",
        "pathogen_type": "Viral (Transmitted by Whitefly Bemisia tabaci)",
        "severity": "HIGH",
        "default_confidence": 92.0,
        "symptoms": "Severe upward rolling, curling, and crinkling of leaves. Interveinal chlorosis (yellowing) and stunted bushy plant growth. Flowers drop and fruit setting is drastically reduced.",
        "organic_remedy": "• Install Yellow Sticky Traps @ 15-20 traps/acre to trap whiteflies.\n• Spray Neem Seed Kernel Extract (NSKE 5%) or 10,000 ppm Neem Oil @ 3 ml/L.\n• Grow border crops (2 rows of Maize or Sorghum) as physical barrier against whitefly entry.",
        "chemical_remedy": "• Target vector whiteflies: Spray Diafenthiuron 50% WP @ 1.2 g/L or Spiromesifen 22.9% SC @ 1 ml/L.\n• Alternative vector control: Acetamiprid 20% SP @ 0.5 g/L or Dinotefuran 20% SG @ 0.5 g/L.",
        "preventive_measures": "Use silver reflective plastic mulch to deter whiteflies. Plant virus-tolerant hybrids (e.g. US-440, ToLCV resistant lines). Remove weed hosts like Parthenium.",
        "recommended_products": [
            {"product_name": "Yellow Sticky Traps (Pack of 25)", "brand": "AgriConnect Eco", "price": 320, "unit": "25 pcs", "category": "Pest Monitoring", "image_url": "https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=400"},
            {"product_name": "Oberon (Spiromesifen 22.9% SC)", "brand": "Bayer", "price": 680, "unit": "100ml", "category": "Insecticide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"}
        ]
    },

    # ── Cotton Diseases ──────────────────────────────────────────────
    {
        "id": "cotton_pink_bollworm",
        "crop": "cotton",
        "crop_name": "Cotton",
        "disease_name": "Pink Bollworm (गुलाबी सुंडी)",
        "scientific_name": "Pectinophora gossypiella",
        "pathogen_type": "Pest / Insect Larva",
        "severity": "CRITICAL",
        "default_confidence": 97.0,
        "symptoms": "Rosetted flowers ('rosette bloom') where petals are twisted and webbed shut. Entry holes in developing bolls plugged with excreta. Stained lint and chewed developing seeds inside bolls.",
        "organic_remedy": "• Install Pink Bollworm Pheromone Traps (Phero-traps with Gossyplure) @ 8 traps/acre.\n• Release egg parasitoid Trichogramma bactrae @ 60,000/acre at weekly intervals.\n• Spray Beauveria bassiana 1.15% WP @ 5 g/L during evening hours.",
        "chemical_remedy": "• At ETL (10% damaged flowers/bolls): Spray Profenofos 40% + Cypermethrin 4% EC @ 2 ml/L.\n• Alternately spray Chlorantraniliprole 18.5% SC (Coragen) @ 0.3 ml/L or Spinetoram 11.7% SC @ 1 ml/L.\n• Follow with Emamectin Benzoate 5% SG @ 0.5 g/L.",
        "preventive_measures": "Strict crop termination by December; avoid ratooning cotton. Promptly shred and bury cotton stalks. Practice refuge planting with non-Bt cotton.",
        "recommended_products": [
            {"product_name": "Coragen (Chlorantraniliprole 18.5% SC)", "brand": "FMC", "price": 1450, "unit": "150ml", "category": "Advanced Insecticide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Pink Bollworm Pheromone Trap Kit", "brand": "PheroTech", "price": 450, "unit": "5 Kits", "category": "Bio-Trap", "image_url": "https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=400"},
            {"product_name": "Proclaim (Emamectin Benzoate 5% SG)", "brand": "Syngenta", "price": 520, "unit": "100g", "category": "Insecticide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },
    {
        "id": "cotton_bacterial_blight",
        "crop": "cotton",
        "crop_name": "Cotton",
        "disease_name": "Bacterial Blight / Angular Leaf Spot (जीवाणु झुलसा)",
        "scientific_name": "Xanthomonas citri pv. malvacearum",
        "pathogen_type": "Bacterial",
        "severity": "HIGH",
        "default_confidence": 91.5,
        "symptoms": "Angular water-soaked spots bounded by leaf veins on lower surface, turning reddish-brown. Black arm phase: dark elongated lesions on petioles and stems causing breakage.",
        "organic_remedy": "• Spray Pseudomonas fluorescens @ 5 g/L.\n• Soak seeds in hot water (52-56°C) for 10-15 minutes or treat with bio-formulations.\n• Remove and destroy infected volunteer plants.",
        "chemical_remedy": "• Spray Streptocycline (Streptomycin sulphate 90% + Tetracycline 10%) @ 100 ppm (1g in 10L water) mixed with Copper Oxychloride 50% WP @ 2.5 g/L.\n• Repeat spray after 12-15 days if rainfall continues.",
        "preventive_measures": "Acid-delint cotton seed before sowing. Avoid excessive nitrogenous fertilizer application. Ensure field has no waterlogging.",
        "recommended_products": [
            {"product_name": "Streptocycline Bactericide (Pack of 5)", "brand": "Hindustan Antibiotics", "price": 190, "unit": "5x6g", "category": "Bactericide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Tata Blitox (Copper Oxychloride 50% WP)", "brand": "Rallis India", "price": 420, "unit": "500g", "category": "Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },

    # ── Rice / Paddy Diseases ─────────────────────────────────────────
    {
        "id": "rice_blast",
        "crop": "rice",
        "crop_name": "Rice / Paddy",
        "disease_name": "Paddy Blast Disease (धान का ब्लास्ट / झोंका)",
        "scientific_name": "Magnaporthe oryzae (Pyricularia oryzae)",
        "pathogen_type": "Fungal",
        "severity": "CRITICAL",
        "default_confidence": 95.0,
        "symptoms": "Spindle-shaped / diamond-shaped lesions with greyish-white center and brown-to-reddish margins on leaves. Neck blast: blackening and rotting at the panicle base leading to chaffy grains.",
        "organic_remedy": "• Foliar spray of Trichoderma harzianum @ 10g/L + Vermiwash (5%).\n• Spray fermented Panchagavya (3%) at tillering and panicle emergence stages.\n• Apply Silica-rich fertilizer (Diatomaceous earth / Potassium silicate) to toughen leaf epidermis.",
        "chemical_remedy": "• Spray Tricyclazole 75% WP (Baan/Beam) @ 0.6 g/L at early symptom or booting stage.\n• Alternatively spray Isoprothiolane 40% EC (Fuji-One) @ 1.5 ml/L.\n• For neck blast protection, spray Kasugamycin 3% SL @ 2 ml/L at 5% flowering.",
        "preventive_measures": "Avoid excessive urea/nitrogen dosing; split N applications in 3-4 stages. Drain standing water for 2-3 days if blast appears. Seed treatment with Carbendazim 2g/kg seed.",
        "recommended_products": [
            {"product_name": "Baan (Tricyclazole 75% WP)", "brand": "Dow AgroSciences", "price": 640, "unit": "250g", "category": "Blast Specialist Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Fuji-One (Isoprothiolane 40% EC)", "brand": "Rallis India", "price": 720, "unit": "500ml", "category": "Systemic Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },
    {
        "id": "rice_sheath_blight",
        "crop": "rice",
        "crop_name": "Rice / Paddy",
        "disease_name": "Sheath Blight (पर्ण आच्छद झुलसा)",
        "scientific_name": "Rhizoctonia solani",
        "pathogen_type": "Fungal (Soil/Water-borne)",
        "severity": "HIGH",
        "default_confidence": 93.0,
        "symptoms": "Oval or snake-skin like greenish-grey lesions on leaf sheaths near water level. Lesions coalesce and move up toward upper leaves and panicles, giving an irregular bleached appearance.",
        "organic_remedy": "• Soil application of Trichoderma viride enriched Farm Yard Manure @ 2.5 kg/acre.\n• Foliar spray of Pseudomonas fluorescens @ 5 g/L.\n• Remove excess weed growth around field bunds.",
        "chemical_remedy": "• Spray Hexaconazole 5% SC (Contaf) @ 2 ml/L.\n• Spray Validamycin 3% L (Sheathmar) @ 2 ml/L directed toward the lower base of tillers.\n• For advanced stage, spray Azoxystrobin 18.2% + Difenoconazole 11.4% SC @ 1 ml/L.",
        "preventive_measures": "Maintain optimal seedling spacing (20x15 cm) to avoid high micro-canopy humidity. Apply recommended Potash (MOP) dosage to strengthen plant cell walls.",
        "recommended_products": [
            {"product_name": "Contaf Plus (Hexaconazole 5% SC)", "brand": "Tata Rallis", "price": 460, "unit": "500ml", "category": "Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"},
            {"product_name": "Sheathmar (Validamycin 3% L)", "brand": "Dhanuka Agritech", "price": 380, "unit": "500ml", "category": "Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"}
        ]
    },

    # ── Wheat Diseases ────────────────────────────────────────────────
    {
        "id": "wheat_yellow_rust",
        "crop": "wheat",
        "crop_name": "Wheat",
        "disease_name": "Yellow / Stripe Rust (पीला रतुआ)",
        "scientific_name": "Puccinia striiformis f. sp. tritici",
        "pathogen_type": "Fungal",
        "severity": "CRITICAL",
        "default_confidence": 97.5,
        "symptoms": "Bright yellow powdery pustules arranged in narrow linear stripes along leaf veins. Rubbing yellow leaf leaves golden dust on fingers. Severe infection leads to shrivelled grains.",
        "organic_remedy": "• Foliar spray of bio-agent Bacillus subtilis @ 5g/L.\n• Spray Sour buttermilk (5%) mixed with Neem kernel extract.\n• Early rogueing of initial yellow rust foci/hotspots.",
        "chemical_remedy": "• Immediate spray of Propiconazole 25% EC (Tilt / Result) @ 1 ml/L or 200 ml in 200L water/acre.\n• Alternatively spray Tebuconazole 25.9% EC (Folicur) @ 1 ml/L.\n• Repeat spray after 15 days if cool humid conditions persist.",
        "preventive_measures": "Sow rust-resistant wheat varieties (e.g. HD-2967, HD-3086, DBW-187, DBW-222). Avoid late sowing (sow before Nov 15). Monitor fields weekly in North-Western plains.",
        "recommended_products": [
            {"product_name": "Tilt (Propiconazole 25% EC)", "brand": "Syngenta", "price": 690, "unit": "250ml", "category": "Systemic Rust Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Folicur (Tebuconazole 25.9% EC)", "brand": "Bayer", "price": 810, "unit": "250ml", "category": "Broad Spectrum Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },
    {
        "id": "wheat_powdery_mildew",
        "crop": "wheat",
        "crop_name": "Wheat",
        "disease_name": "Powdery Mildew (चूर्णिल आसिता)",
        "scientific_name": "Blumeria graminis f. sp. tritici",
        "pathogen_type": "Fungal",
        "severity": "MEDIUM",
        "default_confidence": 92.5,
        "symptoms": "White to greyish cottony powdery patches on upper leaf surface, sheath, and stem. Later patches turn dull brown with tiny black fruiting bodies (cleistothecia).",
        "organic_remedy": "• Spray Wettable Sulphur 80% WDG (Sulfex) @ 2.5 g/L.\n• Foliar spray of Baking Soda (Sodium bicarbonate) @ 3g/L with mild horticultural soap.\n• Ensure balanced canopy without overcrowded sowing.",
        "chemical_remedy": "• Spray Propiconazole 25% EC @ 1 ml/L or Hexaconazole 5% EC @ 2 ml/L.\n• In severe conditions, spray Fenbuconazole 24% SC @ 0.5 ml/L.",
        "preventive_measures": "Avoid excess nitrogen fertilizer. Encourage adequate sunlight penetration across the crop canopy.",
        "recommended_products": [
            {"product_name": "Sulfex (Wettable Sulphur 80% WDG)", "brand": "Excel Crop Care", "price": 240, "unit": "1kg", "category": "Fungicide & Acaricide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"},
            {"product_name": "Tilt (Propiconazole 25% EC)", "brand": "Syngenta", "price": 690, "unit": "250ml", "category": "Systemic Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"}
        ]
    },

    # ── Chilli Diseases ───────────────────────────────────────────────
    {
        "id": "chilli_anthracnose",
        "crop": "chilli",
        "crop_name": "Chilli",
        "disease_name": "Anthracnose / Die-back & Fruit Rot (फल सड़न / डाई-बैक)",
        "scientific_name": "Colletotrichum capsici",
        "pathogen_type": "Fungal",
        "severity": "HIGH",
        "default_confidence": 94.0,
        "symptoms": "Drying of twigs from top downward (die-back). Circular sunken dark brown blemishes on ripe red chillies with concentric rings of acervuli. Black fungal dots on fruit skin.",
        "organic_remedy": "• Seed treatment with Trichoderma viride @ 10g/kg seed.\n• Foliar spray of Bordeaux mixture (1%) or Copper Hydroxide @ 2g/L.\n• Apply cow dung-urine extract spray (1:10 dilution).",
        "chemical_remedy": "• Spray Azoxystrobin 23% SC @ 1 ml/L or Pyraclostrobin 20% WG (Cabrio Top) @ 2 g/L.\n• Alternately spray Difenoconazole 25% EC (Score) @ 0.5 ml/L.\n• Spray Mancozeb 75% WP @ 2.5 g/L at flower initiation stage.",
        "preventive_measures": "Collect and destroy dried diseased twigs. Use disease-free certified seeds. Maintain good soil drainage and avoid fruit touching wet soil.",
        "recommended_products": [
            {"product_name": "Cabrio Top (Pyraclostrobin + Metiram)", "brand": "BASF", "price": 890, "unit": "300g", "category": "Premium Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Score (Difenoconazole 25% EC)", "brand": "Syngenta", "price": 610, "unit": "100ml", "category": "Systemic Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },
    {
        "id": "chilli_murda_complex",
        "crop": "chilli",
        "crop_name": "Chilli",
        "disease_name": "Chilli Leaf Curl / Murda Complex (मुरड़ा रोग / पर्ण कुंचन)",
        "scientific_name": "Vector-borne (Thrips Scirtothrips dorsalis + Mites Polyphagotarsonemus latus)",
        "pathogen_type": "Pest & Viral Complex",
        "severity": "HIGH",
        "default_confidence": 93.5,
        "symptoms": "Upward cupping / boat-shaped curling indicates Thrips infestation; downward curling and inverted spoon shape indicates Yellow Mite attack. Thickened brittle leaves and flower drop.",
        "organic_remedy": "• Install Blue Sticky Traps for Thrips and Yellow Traps for Whiteflies @ 20/acre.\n• Spray Pongamia oil or Neem oil (10,000 ppm) @ 3 ml/L.\n• Foliar application of Agniastra or Dashparni Ark (10% formulation).",
        "chemical_remedy": "• For Thrips: Spray Fipronil 5% SC (Regent) @ 2 ml/L or Spinetoram 11.7% SC @ 1 ml/L.\n• For Mites: Spray Propargite 57% EC (Omite) @ 2 ml/L or Fenpyroximate 5% EC @ 1.5 ml/L.\n• Combo spray: Acephate 50% + Imidacloprid 1.8% SP @ 2 g/L.",
        "preventive_measures": "Grow border crop of 2-3 rows of Maize/Bajra. Avoid water stress in dry hot spells. Transplant healthy nursery seedlings.",
        "recommended_products": [
            {"product_name": "Regent (Fipronil 5% SC)", "brand": "Bayer", "price": 540, "unit": "250ml", "category": "Thrips Insecticide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Blue Sticky Traps for Thrips (Pack of 20)", "brand": "AgriConnect Eco", "price": 280, "unit": "20 pcs", "category": "IPM Trap", "image_url": "https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=400"}
        ]
    },

    # ── Potato Diseases ───────────────────────────────────────────────
    {
        "id": "potato_late_blight",
        "crop": "potato",
        "crop_name": "Potato",
        "disease_name": "Potato Late Blight (आलू का पछेती झुलसा)",
        "scientific_name": "Phytophthora infestans",
        "pathogen_type": "Fungal-like (Oomycete)",
        "severity": "CRITICAL",
        "default_confidence": 98.0,
        "symptoms": "Water-soaked blackish-brown blotches on leaves that spread within 48 hours. White mildew appears on underside in high humidity. Tubers turn rusty brown beneath skin and rot rapidly.",
        "organic_remedy": "• Prophylactic spray of Copper Sulphate + Lime (Bordeaux mixture 1%).\n• Spray Bacillus amyloliquefaciens bio-fungicide @ 5 g/L.\n• Earthing up to cover tubers under minimum 10-12 cm soil layer.",
        "chemical_remedy": "• Preventive: Mancozeb 75% WP @ 2.5 g/L or Chlorothalonil 75% WP @ 2 g/L.\n• Curative / Immediate: Cymoxanil 8% + Mancozeb 64% WP @ 2 g/L or Famoxadone 16.6% + Cymoxanil 22.1% SC @ 1 ml/L.\n• Alternately spray Infinito (Fluopicolide + Propamocarb) @ 3 ml/L.",
        "preventive_measures": "Use certified disease-free seed tubers. Avoid excess irrigation during fog/cold waves. Haulm cutting (dehaulming) 10-12 days prior to harvest to safeguard tubers.",
        "recommended_products": [
            {"product_name": "Curzate (Cymoxanil 8% + Mancozeb 64%)", "brand": "Corteva", "price": 790, "unit": "500g", "category": "Late Blight Specialist", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Infinito (Fluopicolide + Propamocarb)", "brand": "Bayer", "price": 1150, "unit": "250ml", "category": "Systemic Oomycide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },

    # ── Soybean Diseases ──────────────────────────────────────────────
    {
        "id": "soybean_rust",
        "crop": "soybean",
        "crop_name": "Soybean",
        "disease_name": "Asian Soybean Rust (सोयाबीन रतुआ)",
        "scientific_name": "Phakopsora pachyrhizi",
        "pathogen_type": "Fungal",
        "severity": "HIGH",
        "default_confidence": 93.0,
        "symptoms": "Tiny brown-to-tan raised pustules on lower leaf surface resembling sand grains. Premature defoliation starting from bottom leaves moving upwards, leading to empty or light pods.",
        "organic_remedy": "• Spray Trichoderma harzianum @ 5g/L.\n• Spray Neem oil (1500 ppm) @ 5 ml/L.\n• Maintain balanced soil potash (K) nutrition.",
        "chemical_remedy": "• Spray Hexaconazole 5% EC @ 2 ml/L or Propiconazole 25% EC @ 1 ml/L.\n• Dual active spray: Pyraclostrobin 133 g/L + Epoxiconazole 50 g/L SE (Opera) @ 1.5 ml/L.\n• Spray Azoxystrobin 11% + Tebuconazole 18.3% SC (Custodia) @ 1.5 ml/L.",
        "preventive_measures": "Sow early-maturing tolerant varieties (JS-335, JS-95-60, NRC-37). Avoid excessively dense sowing. Inspect lower leaves regularly during flowering and pod development.",
        "recommended_products": [
            {"product_name": "Custodia (Azoxystrobin 11% + Tebuconazole 18.3%)", "brand": "ADAMA", "price": 890, "unit": "500ml", "category": "Dual Systemic Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "Contaf (Hexaconazole 5% EC)", "brand": "Tata Rallis", "price": 440, "unit": "500ml", "category": "Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"}
        ]
    },

    # ── Sugarcane Diseases ────────────────────────────────────────────
    {
        "id": "sugarcane_red_rot",
        "crop": "sugarcane",
        "crop_name": "Sugarcane",
        "disease_name": "Red Rot (गन्ने का लाल सड़न रोग)",
        "scientific_name": "Colletotrichum falcatum",
        "pathogen_type": "Fungal",
        "severity": "CRITICAL",
        "default_confidence": 96.0,
        "symptoms": "Third or fourth leaf from crown loses turgidity and withers. Splitting open cane reveals reddened internal tissues interspersed with characteristic white cross-wise patches and alcohol odor.",
        "organic_remedy": "• Sett treatment with Trichoderma viride @ 10g/L water for 30 minutes.\n• Apply bio-enriched compost with beneficial mycorrhizae.\n• Uproot and burn infected clumps with root stock immediately.",
        "chemical_remedy": "• Sett dipping in Carbendazim 50% WP @ 2g/L or Thiophanate Methyl 70% WP @ 1.5g/L before planting.\n• Soil drench around affected stool with Copper Oxychloride @ 3g/L.\n• Note: Systemic chemical sprays have limited cure once internal pith is infected.",
        "preventive_measures": "Plant disease-resistant varieties (Co-0238, Co-86032, CoM-0265). Always use disease-free 3-budded setts from nursery plots. Avoid ratooning of infected fields.",
        "recommended_products": [
            {"product_name": "Bavistin (Carbendazim 50% WP)", "brand": "Crystal Crop", "price": 360, "unit": "500g", "category": "Sett Treatment Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"},
            {"product_name": "Roko (Thiophanate Methyl 70% WP)", "brand": "Biostadt", "price": 490, "unit": "500g", "category": "Broad Spectrum Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"}
        ]
    },

    # ── Groundnut Diseases ────────────────────────────────────────────
    {
        "id": "groundnut_tikka",
        "crop": "groundnut",
        "crop_name": "Groundnut / Peanut",
        "disease_name": "Tikka Leaf Spot (टिक्का / पर्ण धब्बा रोग)",
        "scientific_name": "Cercospora arachidicola (Early) & Phaeoisariopsis personata (Late)",
        "pathogen_type": "Fungal",
        "severity": "HIGH",
        "default_confidence": 95.0,
        "symptoms": "Early tikka: circular reddish-brown spots surrounded by prominent bright yellow halo. Late tikka: smaller, dark blackish-brown spots mostly without yellow halo. Extensive defoliation.",
        "organic_remedy": "• Foliar spray of 5% Neem Seed Kernel Extract (NSKE) at 35 and 50 days after sowing.\n• Spray Trichoderma viride @ 5 g/L.\n• Apply wood ash dusting on foliage early morning.",
        "chemical_remedy": "• Spray Hexaconazole 5% + Captan 70% WP (Taqat) @ 2 g/L.\n• Alternately spray Mancozeb 75% WP @ 2 g/L or Carbendazim 50% WP @ 1 g/L.\n• For severe infection: Tebuconazole 25.9% EC @ 1.25 ml/L.",
        "preventive_measures": "Seed treatment with Thiram 3g/kg or Trichoderma 10g/kg. Practice crop rotation with Cereals (Maize, Pearl Millet). Collect and burn infected crop debris after harvest.",
        "recommended_products": [
            {"product_name": "Taqat (Hexaconazole 5% + Captan 70% WP)", "brand": "Tata Rallis", "price": 580, "unit": "500g", "category": "Tikka Specialist Fungicide", "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400"},
            {"product_name": "Indofil M-45 (Mancozeb 75% WP)", "brand": "Indofil", "price": 380, "unit": "500g", "category": "Contact Fungicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"}
        ]
    },

    # ── Maize Diseases ────────────────────────────────────────────────
    {
        "id": "maize_fall_armyworm",
        "crop": "maize",
        "crop_name": "Maize / Corn",
        "disease_name": "Fall Armyworm (फॉल आर्मीवर्म / लश्करी सुंडी)",
        "scientific_name": "Spodoptera frugiperda",
        "pathogen_type": "Pest / Caterpillar",
        "severity": "CRITICAL",
        "default_confidence": 96.5,
        "symptoms": "Window pane feeding damage on young whorl leaves with large ragged pinholes. Heavy accumulation of sawdust-like fecal frass in central whorl. Tassels and young cobs bored into.",
        "organic_remedy": "• Apply fine sand mixed with lime (9:1 ratio) or dry wood ash directly into whorls.\n• Release egg parasitoid Trichogramma pretiosum @ 50,000/acre.\n• Spray Bacillus thuringiensis (Bt) kurstaki @ 2 g/L or Metarhizium anisopliae @ 5 g/L.",
        "chemical_remedy": "• Spray Chlorantraniliprole 18.5% SC (Coragen) @ 0.4 ml/L directed into whorls.\n• Alternately spray Spinetoram 11.7% SC (Delegate) @ 0.5 ml/L.\n• Second rotation: Emamectin Benzoate 5% SG @ 0.4 g/L.",
        "preventive_measures": "Community-level synchronous sowing. Install FAW pheromone traps @ 5 traps/acre. Plant 3-4 rows of Napier grass around maize field as trap crop.",
        "recommended_products": [
            {"product_name": "Delegate (Spinetoram 11.7% SC)", "brand": "Corteva", "price": 1250, "unit": "100ml", "category": "Advanced Larvicide", "image_url": "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=400"},
            {"product_name": "FAW Pheromone Trap Kit (Spodoptera)", "brand": "PheroTech", "price": 420, "unit": "5 Kits", "category": "Bio-Trap", "image_url": "https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=400"}
        ]
    }
]

# Quick lookup by ID and by Crop
DISEASE_BY_ID = {d["id"]: d for d in DISEASE_DATABASE}
