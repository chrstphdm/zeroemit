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
