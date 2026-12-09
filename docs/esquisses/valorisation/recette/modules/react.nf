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
