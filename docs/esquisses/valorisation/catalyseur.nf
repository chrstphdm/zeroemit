process EXTRACT {
    input:
    path reading

    output:
    path "${reading.baseName}.metals.json"

    script:
    """
    echo metals > ${reading.baseName}.metals.json
    """
}

process FORGE {
    input:
    path metals

    output:
    path 'catalyst.json'

    script:
    """
    cat ${metals} > catalyst.json
    """
}

process REACT {
    input:
    path reading
    path catalyst

    output:
    path "${reading.baseName}.treated.json"

    script:
    """
    cat ${catalyst} > ${reading.baseName}.treated.json
    """
}

workflow {
    tiles = channel.fromPath('map/tiles/*.json')
    metals = EXTRACT(tiles)
    catalyst = FORGE(metals.collect())
    REACT(tiles, catalyst).view { f -> f.name }
}
